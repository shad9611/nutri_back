import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/user.entity';
import { ProfessionalLicenseStatus, UserRole } from '../users/user.enums';
import { ReviewProfessionalLicenseDto } from './dto/review-professional-license.dto';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  async listProfessionalLicenses() {
    const users = await this.usersRepository.find({
      where: {
        role: UserRole.NUTRITIONIST,
        professionalLicenseStatus: ProfessionalLicenseStatus.PENDING,
      },
      select: {
        id: true,
        name: true,
        email: true,
        professionalLicense: true,
        professionalLicenseStatus: true,
        createdAt: true,
      },
      order: { createdAt: 'ASC' },
    });

    return users;
  }

  async reviewProfessionalLicense(
    userId: number,
    reviewerId: number,
    dto: ReviewProfessionalLicenseDto,
  ) {
    const user = await this.usersRepository.findOne({
      where: { id: userId, role: UserRole.NUTRITIONIST },
    });
    if (!user || !user.professionalLicense) {
      throw new NotFoundException('Solicitud de cédula profesional no encontrada');
    }
    if (user.professionalLicenseStatus !== ProfessionalLicenseStatus.PENDING) {
      throw new ConflictException('La solicitud ya fue revisada o no está pendiente');
    }

    if (dto.status === ProfessionalLicenseStatus.REJECTED && !dto.note?.trim()) {
      throw new BadRequestException('Debes indicar el motivo del rechazo.');
    }

    user.professionalLicenseStatus = dto.status;
    user.licenseReviewNote = dto.note?.trim() || null;
    user.licenseReviewedAt = new Date();
    user.licenseReviewedBy = reviewerId;

    const saved = await this.usersRepository.save(user);
    return {
      id: saved.id,
      name: saved.name,
      email: saved.email,
      professionalLicense: saved.professionalLicense,
      professionalLicenseStatus: saved.professionalLicenseStatus,
      licenseReviewNote: saved.licenseReviewNote,
      licenseReviewedAt: saved.licenseReviewedAt,
      licenseReviewedBy: saved.licenseReviewedBy,
    };
  }
}
