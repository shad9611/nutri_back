import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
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
import { StorageService } from 'src/storage/storage.service';

interface CreateUserData {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  professionalLicense?: string | null;
  professionalLicenseStatus?: ProfessionalLicenseStatus | null;
  phone?: string | null;
  specialty?: string | null;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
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
      phone: data.phone?.trim() || null,
      specialty: data.specialty?.trim() || null,
    });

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

  async updateProfile(
    id: number,
    data: {
      name?: string;
      phone?: string | null;
      professionalLicense?: string | null;
      specialty?: string | null;
    },
  ): Promise<User> {
    const user = await this.findById(id);

    if (data.name !== undefined) {
      const nextName = data.name.trim();
      if (nextName !== user.name && user.role === UserRole.NUTRITIONIST) {
        user.professionalLicenseStatus = user.professionalLicense
          ? ProfessionalLicenseStatus.PENDING
          : null;
        user.licenseReviewNote = null;
        user.licenseReviewedAt = null;
        user.licenseReviewedBy = null;
      }
      user.name = nextName;
    }

    if (data.phone !== undefined) {
      user.phone = data.phone?.trim() || null;
    }

    if (data.professionalLicense !== undefined) {
      if (user.role === UserRole.CLIENT) {
        throw new ForbiddenException(
          'Los clientes no pueden registrar una cédula profesional',
        );
      }

      const nextLicense = data.professionalLicense?.trim() || null;

      if (nextLicense && nextLicense !== user.professionalLicense) {
        const existingLicense =
          await this.findByProfessionalLicense(nextLicense);

        if (existingLicense && existingLicense.id !== user.id) {
          throw new ConflictException(
            'La cédula profesional ya está registrada',
          );
        }
      }

      if (nextLicense !== user.professionalLicense) {
        user.professionalLicense = nextLicense;
        user.professionalLicenseStatus = nextLicense
          ? ProfessionalLicenseStatus.PENDING
          : null;
        user.licenseReviewNote = null;
        user.licenseReviewedAt = null;
        user.licenseReviewedBy = null;
      }
    }

    if (data.specialty !== undefined) {
      if (user.role === UserRole.CLIENT) {
        throw new ForbiddenException(
          'Los clientes no pueden registrar una especialidad',
        );
      }

      user.specialty = data.specialty?.trim() || null;
    }

    return this.usersRepository.save(user);
  }

  async setPasswordByEmail(email: string, newPassword: string): Promise<void> {
    const user = await this.findByEmail(email);

    if (!user || !user.status) {
      throw new NotFoundException('Usuario no encontrado');
    }

    user.passwordHash = await argon2.hash(newPassword);

    await this.usersRepository.save(user);
  }

  async deactivate(id: number): Promise<void> {
    const user = await this.findById(id);

    user.status = false;

    await this.usersRepository.save(user);
  }

  async delete(id: number, currentPassword: string): Promise<void> {
    const user = await this.findById(id);

    if (!(await argon2.verify(user.passwordHash, currentPassword))) {
      throw new UnauthorizedException('La contraseña actual es incorrecta');
    }

    if (user.avatarKey) {
      await this.storageService.delete(user.avatarKey);
    }

    await this.usersRepository.softRemove(user);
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
