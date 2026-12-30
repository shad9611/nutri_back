import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';

import { UsersService } from '../users/users.service';
import { User } from '../users/user.entity';
import { UserRole } from '../users/user.enums';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { StorageService } from 'src/storage/storage.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly storageService: StorageService,
  ) {}

  async register(registerDto: RegisterDto) {
    const name = registerDto.name.trim();
    const email = registerDto.email.trim().toLowerCase();

    const existingUser = await this.usersService.findByEmail(email);
    if (existingUser) {
      throw new ConflictException('El correo electrónico ya está registrado');
    }

    const passwordHash = await argon2.hash(registerDto.password);

    // Public self-registration always creates a client.
    // Privileged roles must be provisioned through a separate trusted process.
    const user = await this.usersService.create({
      name,
      email,
      passwordHash,
      role: UserRole.CLIENT,
      professionalLicense: null,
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
      status: user.status,
      avatarUrl,
    };
  }
}
