import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import { randomUUID } from 'crypto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { User } from './user.entity';
import { ProfessionalLicenseStatus, UserRole } from './user.enums';
import { StorageService } from '../storage/storage.service';
import { PatientProfessionalAccess } from '../patients/patient-professional-access.entity';
import { UserResponseDto } from './dto/user-response.dto';

interface CreateUserData {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  professionalLicense?: string | null;
  professionalLicenseStatus?: ProfessionalLicenseStatus | null;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    @InjectRepository(PatientProfessionalAccess)
    private readonly patientAccessRepository: Repository<PatientProfessionalAccess>,
    private readonly storageService: StorageService,
  ) {}

  async findById(id: number): Promise<User> {
    const user = await this.usersRepository.findOne({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    return user;
  }

  async toResponse(user: User): Promise<UserResponseDto> {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      professionalLicense: user.professionalLicense,
      professionalLicenseStatus: user.professionalLicenseStatus,
      status: user.status,
      avatarUrl: user.avatarKey
        ? await this.storageService.getSignedUrl(user.avatarKey)
        : null,
    };
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: {
        email: email.trim().toLowerCase(),
      },
    });
  }

  async findByProfessionalLicense(
    professionalLicense: string,
  ): Promise<User | null> {
    return this.usersRepository.findOne({
      where: {
        professionalLicense: professionalLicense.trim(),
      },
    });
  }

  async create(data: CreateUserData): Promise<User> {
    const email = data.email.trim().toLowerCase();

    const existingUser = await this.findByEmail(email);

    if (existingUser) {
      throw new ConflictException('El correo electrónico ya está registrado');
    }

    if (data.professionalLicense) {
      const existingLicense = await this.findByProfessionalLicense(
        data.professionalLicense,
      );

      if (existingLicense) {
        throw new ConflictException('La cédula profesional ya está registrada');
      }
    }

    const user = this.usersRepository.create({
      name: data.name.trim(),
      email,
      passwordHash: data.passwordHash,
      role: data.role,
      professionalLicense: data.professionalLicense?.trim() ?? null,
      professionalLicenseStatus: data.professionalLicenseStatus ?? null,
    });

    return this.usersRepository.save(user);
  }

  async updateProfile(id: number, name: string): Promise<User> {
    const user = await this.findById(id);
    const normalizedName = name.trim();

    if (!normalizedName) {
      throw new BadRequestException('El nombre es obligatorio');
    }

    user.name = normalizedName;
    return this.usersRepository.save(user);
  }

  async updatePassword(
    id: number,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await this.findById(id);

    if (!(await argon2.verify(user.passwordHash, currentPassword))) {
      throw new UnauthorizedException('La contraseña actual es incorrecta');
    }

    user.passwordHash = await argon2.hash(newPassword);

    await this.usersRepository.save(user);
  }

  async deactivate(id: number): Promise<void> {
    const user = await this.findById(id);
    await this.assertNotPatientOwner(id);

    user.status = false;

    await this.usersRepository.save(user);
  }

  async delete(id: number, currentPassword: string): Promise<void> {
    const user = await this.findById(id);

    if (!(await argon2.verify(user.passwordHash, currentPassword))) {
      throw new UnauthorizedException('La contraseña actual es incorrecta');
    }

    await this.assertNotPatientOwner(id);

    if (user.avatarKey) {
      await this.storageService.delete(user.avatarKey);
    }

    await this.usersRepository.softRemove(user);
  }

  private async assertNotPatientOwner(userId: number): Promise<void> {
    const ownsPatients = await this.patientAccessRepository.exist({
      where: { professionalUserId: userId, permission: 'owner' },
    });
    if (ownsPatients) {
      throw new ConflictException(
        'Transfiere la propiedad de tus pacientes antes de desactivar o eliminar la cuenta.',
      );
    }
  }

  async updateAvatar(userId: number, file: Express.Multer.File): Promise<User> {
    const user = await this.findById(userId);

    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    if (!file) {
      throw new BadRequestException('La imagen es requerida');
    }

    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];

    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        'Solo se permiten imágenes JPG, PNG o WEBP',
      );
    }

    const maxSize = 5 * 1024 * 1024;

    if (file.size > maxSize) {
      throw new BadRequestException('La imagen no puede superar los 5 MB');
    }

    const extensionMap: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
    };

    const extension = extensionMap[file.mimetype];
    const isValidImage =
      file.mimetype === 'image/jpeg'
        ? file.buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))
        : file.mimetype === 'image/png'
          ? file.buffer
              .subarray(0, 8)
              .equals(
                Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
              )
          : file.buffer.toString('ascii', 0, 4) === 'RIFF' &&
            file.buffer.toString('ascii', 8, 12) === 'WEBP';

    if (!isValidImage) {
      throw new BadRequestException(
        'El contenido del archivo no coincide con una imagen JPG, PNG o WEBP',
      );
    }

    const previousAvatarKey = user.avatarKey;
    const avatarKey = `avatars/${userId}/${randomUUID()}.${extension}`;

    await this.storageService.upload(avatarKey, file.buffer, file.mimetype);

    user.avatarKey = avatarKey;

    const savedUser = await this.usersRepository.save(user);

    if (previousAvatarKey) {
      await this.storageService.delete(previousAvatarKey);
    }

    return savedUser;
  }
}
