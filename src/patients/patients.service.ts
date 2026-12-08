import {
  ConflictException,
  Logger,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes, createHash } from 'node:crypto';
import * as argon2 from 'argon2';
import { IsNull } from 'typeorm';
import { CreatePatientDto } from './dto/create-patient.dto';
import { ListPatientsQueryDto } from './dto/list-patients-query.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { Patients } from './patient.entity';
import { NutritionConfigService } from '../clinical/nutrition-config/nutrition-config.service';
import { TransactionContext } from '../database/transaction/transaction-context.service';
import { PatientAccessService } from './patient-access.service';
import { User } from '../users/user.entity';
import { UserRole } from '../users/user.enums';
import { PasswordResetToken } from '../auth/password-reset-token.entity';
import { PasswordResetMailService } from '../auth/password-reset-mail.service';

const PATIENT_INVITATION_TTL_MS = 15 * 60 * 1000;

@Injectable()
export class PatientsService {
  private readonly logger = new Logger(PatientsService.name);

  constructor(
    private readonly transactionContext: TransactionContext,
    private readonly nutritionConfigService: NutritionConfigService,
    private readonly patientAccessService: PatientAccessService,
    private readonly passwordResetMailService: PasswordResetMailService,
  ) {}

  async create(
    dto: CreatePatientDto,
    professionalUserId: number,
  ): Promise<Patients> {
    await this.patientAccessService.requireProfessionalUser(professionalUserId);
    const patientsRepository = this.transactionContext.getRepository(Patients);

    const email = dto.email.trim().toLowerCase();

    const exists = await patientsRepository.existsBy({ email });

    if (exists) {
      throw new ConflictException('Ya existe un paciente con este email');
    }

    const patient = patientsRepository.create({
      name: dto.name.trim(),
      email,
      phone: dto.phone.trim(),
      age: dto.age,
      gender: dto.gender,

      height: dto.height ?? null,
      weight: dto.weight ?? null,

      objective: dto.objective ?? null,
      medicalHistory: dto.medicalHistory ?? null,
      allergies: dto.allergies ?? null,

      status: dto.status,
      activeDietPlan: dto.activeDietPlan ? 1 : 0,
    });

    const savedPatient = await patientsRepository.save(patient);

    await this.patientAccessService.createOwnerAccess(
      savedPatient.id,
      professionalUserId,
      this.transactionContext.getManager(),
    );
    await this.nutritionConfigService.create(savedPatient.id);

    return savedPatient;
  }

  async invitePatientAccount(
    patientId: number,
    nutritionistUserId: number,
  ): Promise<{ message: string }> {
    await this.patientAccessService.requirePatientPermission(
      patientId,
      nutritionistUserId,
      'owner',
    );
    this.passwordResetMailService.assertConfigured();

    const manager = this.transactionContext.getManager();
    const invitation = await manager.transaction(async (transaction) => {
      const patients = transaction.getRepository(Patients);
      const patient = await patients.findOne({
        where: { id: patientId, deletedAt: IsNull() },
        lock: { mode: 'pessimistic_write' },
      });
      if (!patient) throw new NotFoundException('Paciente no encontrado');
      if (patient.userId !== null) {
        throw new ConflictException(
          'El expediente ya tiene una cuenta de paciente vinculada.',
        );
      }

      const email = patient.email.trim().toLowerCase();
      const users = transaction.getRepository(User);
      const existingUser = await users.findOne({ where: { email } });
      if (existingUser) {
        throw new ConflictException(
          'El correo del paciente ya está asociado a otra cuenta.',
        );
      }

      const temporaryPassword = randomBytes(48).toString('base64url');
      const user = await users.save(
        users.create({
          name: patient.name,
          email,
          passwordHash: await argon2.hash(temporaryPassword),
          role: UserRole.CLIENT,
          professionalLicense: null,
          professionalLicenseStatus: null,
          avatarKey: null,
          status: true,
        }),
      );
      patient.userId = user.id;
      await patients.save(patient);

      const token = randomBytes(32).toString('base64url');
      const tokenHash = createHash('sha256').update(token).digest('hex');
      await transaction.getRepository(PasswordResetToken).save(
        transaction.getRepository(PasswordResetToken).create({
          userId: user.id,
          tokenHash,
          expiresAt: new Date(Date.now() + PATIENT_INVITATION_TTL_MS),
        }),
      );

      return { userId: user.id, email, token, tokenHash };
    });

    try {
      await this.passwordResetMailService.sendPasswordResetLink(
        invitation.email,
        invitation.token,
      );
    } catch (error) {
      try {
        await manager.transaction(async (transaction) => {
          await transaction
            .getRepository(Patients)
            .update(
              { id: patientId, userId: invitation.userId },
              { userId: null },
            );
          await transaction
            .getRepository(PasswordResetToken)
            .delete({ tokenHash: invitation.tokenHash });
          await transaction.getRepository(User).delete(invitation.userId);
        });
      } catch (cleanupError) {
        this.logger.error(
          'No se pudo revertir la cuenta de paciente tras fallar el envío de invitación.',
          cleanupError instanceof Error ? cleanupError.stack : undefined,
        );
      }
      throw error;
    }

    return {
      message: 'Se envió al paciente un enlace para activar su cuenta.',
    };
  }

  async findAll(query: ListPatientsQueryDto, professionalUserId: number) {
    const patientsRepository = this.transactionContext.getRepository(Patients);

    const { page, limit, search, status } = query;
    const accessiblePatientIds =
      await this.patientAccessService.accessiblePatientIds(professionalUserId);
    if (accessiblePatientIds.length === 0) {
      return { items: [], total: 0, page, limit };
    }
    const builder = patientsRepository
      .createQueryBuilder('patient')
      .where('patient.id IN (:...accessiblePatientIds)', {
        accessiblePatientIds,
      })
      .andWhere('patient.deletedAt IS NULL')
      .orderBy('patient.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (status) builder.andWhere('patient.status = :status', { status });
    if (search?.trim()) {
      builder.andWhere(
        '(patient.name LIKE :search OR patient.email LIKE :search)',
        {
          search: `%${search.trim()}%`,
        },
      );
    }

    const [items, total] = await builder.getManyAndCount();
    return { items, total, page, limit };
  }

  async findOne(
    id: number,
    professionalUserId: number,
    permission: 'reader' | 'editor' | 'owner' = 'reader',
  ): Promise<Patients> {
    await this.patientAccessService.requirePatientPermission(
      id,
      professionalUserId,
      permission,
    );
    const patientsRepository = this.transactionContext.getRepository(Patients);
    const patient = await patientsRepository.findOne({
      where: { id, deletedAt: IsNull() },
    });
    if (!patient) throw new NotFoundException('Paciente no encontrado');
    return patient;
  }

  async update(
    id: number,
    dto: UpdatePatientDto,
    professionalUserId: number,
  ): Promise<Patients> {
    const patientsRepository = this.transactionContext.getRepository(Patients);
    const patient = await this.findOne(id, professionalUserId, 'editor');

    if (dto.email) {
      const email = dto.email.trim().toLowerCase();

      const exists = await patientsRepository.existsBy({ email });

      if (exists && email !== patient.email) {
        throw new ConflictException('Ya existe un paciente con este email');
      }

      patient.email = email;
    }

    if (dto.name !== undefined) {
      patient.name = dto.name.trim();
    }

    if (dto.phone !== undefined) {
      patient.phone = dto.phone.trim();
    }

    if (dto.age !== undefined) {
      patient.age = dto.age;
    }

    if (dto.gender !== undefined) {
      patient.gender = dto.gender;
    }

    if (dto.height !== undefined) {
      patient.height = dto.height;
    }

    if (dto.weight !== undefined) {
      patient.weight = dto.weight;
    }

    if (dto.objective !== undefined) {
      patient.objective = dto.objective;
    }

    if (dto.medicalHistory !== undefined) {
      patient.medicalHistory = dto.medicalHistory;
    }

    if (dto.allergies !== undefined) {
      patient.allergies = dto.allergies;
    }

    if (dto.status !== undefined) {
      patient.status = dto.status;
    }

    if (dto.activeDietPlan !== undefined) {
      patient.activeDietPlan = dto.activeDietPlan ? 1 : 0;
    }

    return patientsRepository.save(patient);
  }

  async remove(id: number, professionalUserId: number): Promise<void> {
    const patientsRepository = this.transactionContext.getRepository(Patients);
    await this.findOne(id, professionalUserId, 'owner');
    await patientsRepository.softDelete(id);
  }
}
