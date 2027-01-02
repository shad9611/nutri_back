import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { randomInt, timingSafeEqual } from 'crypto';

import { UsersService } from '../users/users.service';
import { User } from '../users/user.entity';
import { ProfessionalLicenseStatus, UserRole } from '../users/user.enums';
import { RegisterDto } from './dto/register.dto';
import { RegisterNutritionistDto } from './dto/register-nutritionist.dto';
import { LoginDto } from './dto/login.dto';
import { StorageService } from 'src/storage/storage.service';
import { RedisService } from '../redis/redis.service';
import { MailService } from '../mail/mail.service';

const PASSWORD_RESET_TTL_SECONDS = 600;
const PASSWORD_RESET_KEY_PREFIX = 'password-reset:';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly storageService: StorageService,
    private readonly redisService: RedisService,
    private readonly configService: ConfigService,
    private readonly mailService: MailService,
  ) {}

  async register(registerDto: RegisterDto) {
    const name = registerDto.name.trim();
    const email = registerDto.email.trim().toLowerCase();

    const existingUser = await this.usersService.findByEmail(email);
    if (existingUser) {
      throw new ConflictException('El correo electrónico ya está registrado');
    }

    const passwordHash = await argon2.hash(registerDto.password);

    // Public client registration can never assign a privileged role.
    // Nutritionists use a separate registration flow with license review.
    const user = await this.usersService.create({
      name,
      email,
      passwordHash,
      role: UserRole.CLIENT,
      professionalLicense: null,
    });

    return this.buildAuthResponse(user);
  }

  async registerNutritionist(dto: RegisterNutritionistDto) {
    const user = await this.usersService.create({
      name: dto.name.trim(),
      email: dto.email.trim().toLowerCase(),
      passwordHash: await argon2.hash(dto.password),
      role: UserRole.NUTRITIONIST,
      professionalLicense: dto.professionalLicense.trim(),
      professionalLicenseStatus: ProfessionalLicenseStatus.PENDING,
      phone: dto.phone.trim(),
      specialty: dto.specialty.trim(),
    });

    return this.buildAuthResponse(user);
  }

  async login(loginDto: LoginDto) {
    const email = loginDto.email.trim().toLowerCase();

    const user = await this.usersService.findByEmail(email);

    if (!user) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    if (!user.status) {
      throw new UnauthorizedException('La cuenta está desactivada');
    }

    const passwordValid = await argon2.verify(
      user.passwordHash,
      loginDto.password,
    );

    if (!passwordValid) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    return this.buildAuthResponse(user);
  }

  async requestPasswordReset(emailInput: string): Promise<string> {
    const email = emailInput.trim().toLowerCase();
    const user = await this.usersService.findByEmail(email);
    const isProduction =
      this.configService.get<string>('NODE_ENV') === 'production';

    const genericMessage =
      'Si el correo existe, recibirás un código de verificación en unos minutos.';

    if (!user || !user.status) {
      return isProduction ? genericMessage : '';
    }

    const code = String(randomInt(100000, 1000000));
    const redis = await this.redisService.getClient();

    await redis.set(
      `${PASSWORD_RESET_KEY_PREFIX}${email}`,
      code,
      'EX',
      PASSWORD_RESET_TTL_SECONDS,
    );

    if (this.mailService.isEnabled()) {
      await this.mailService.sendPasswordResetCode(email, code);
      return genericMessage;
    }

    if (isProduction) {
      this.logger.warn(
        `Código de recuperación generado para ${email}, pero SMTP no está configurado.`,
      );
      return genericMessage;
    }

    return code;
  }

  async confirmPasswordReset(
    emailInput: string,
    code: string,
    newPassword: string,
  ): Promise<{ message: string }> {
    const email = emailInput.trim().toLowerCase();
    const redisKey = `${PASSWORD_RESET_KEY_PREFIX}${email}`;
    const redis = await this.redisService.getClient();
    const storedCode = await redis.get(redisKey);

    if (!storedCode) {
      throw new BadRequestException(
        'El código de verificación es inválido o ha expirado',
      );
    }

    const expected = Buffer.from(storedCode, 'utf8');
    const provided = Buffer.from(code.trim(), 'utf8');

    if (
      expected.length !== provided.length ||
      !timingSafeEqual(expected, provided)
    ) {
      throw new BadRequestException(
        'El código de verificación es inválido o ha expirado',
      );
    }

    await this.usersService.setPasswordByEmail(email, newPassword);
    await redis.del(redisKey);

    return { message: 'Contraseña restablecida correctamente' };
  }

  private async buildAuthResponse(user: User) {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      accessToken,
      user: await this.toUserResponse(user),
    };
  }

  private async toUserResponse(user: User) {
    const avatarUrl = user.avatarKey
      ? await this.storageService.getSignedUrl(user.avatarKey)
      : null;

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      professionalLicense: user.professionalLicense,
      professionalLicenseStatus: user.professionalLicenseStatus,
      licenseReviewNote: user.licenseReviewNote,
      licenseReviewedAt: user.licenseReviewedAt,
      phone: user.phone,
      specialty: user.specialty,
      status: user.status,
      avatarUrl,
    };
  }
}
