import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { IsNull } from 'typeorm';
import { CreatePatientDto } from './dto/create-patient.dto';
import { ListPatientsQueryDto } from './dto/list-patients-query.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { Patients } from './patient.entity';
import { NutritionConfigService } from 'src/clinical/nutrition-config/nutrition-config.service';
import { TransactionContext } from 'src/database/transaction/transaction-context.service';
import { PatientAccessService } from './patient-access.service';

@Injectable()
export class PatientsService {
  constructor(
    private readonly transactionContext: TransactionContext,
    private readonly nutritionConfigService: NutritionConfigService,
    private readonly patientAccessService: PatientAccessService,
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
