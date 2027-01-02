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
    return this.usersRepository
      .createQueryBuilder('user')
      .select([
        'user.id',
        'user.name',
        'user.email',
        'user.professionalLicense',
        'user.professionalLicenseStatus',
        'user.createdAt',
      ])
      .where('user.role = :role', { role: UserRole.NUTRITIONIST })
      .andWhere('user.professionalLicense IS NOT NULL')
      .andWhere(
        '(user.professionalLicenseStatus = :pending OR user.professionalLicenseStatus IS NULL)',
        { pending: ProfessionalLicenseStatus.PENDING },
      )
      .orderBy('user.createdAt', 'ASC')
      .getMany();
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
    if (
      user.professionalLicenseStatus !== ProfessionalLicenseStatus.PENDING &&
      user.professionalLicenseStatus !== null
    ) {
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
