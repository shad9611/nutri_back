import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { User } from './user.entity';
import { ProfessionalLicenseStatus, UserRole } from './user.enums';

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
    });

    return this.usersRepository.save(user);
  }

  async updatePassword(id: number, passwordHash: string): Promise<void> {
    const user = await this.findById(id);

    user.passwordHash = passwordHash;

    await this.usersRepository.save(user);
  }

  async deactivate(id: number): Promise<void> {
    const user = await this.findById(id);

    user.status = false;

    await this.usersRepository.save(user);
  }

  async delete(id: number): Promise<void> {
    const user = await this.findById(id);

    await this.usersRepository.softRemove(user);
  }
}
