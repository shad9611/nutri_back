import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { Patients } from '../../patients/patient.entity';
import { AuthenticatedUser } from '../../auth/interfaces/authenticated-request';
import { UserRole } from '../../users/user.enums';
import { ProgressRecords } from '../entities/progress-record.entity';
import { CreateProgressRecordDto } from '../dto/create-progress-record.dto';
import { UpdateProgressRecordDto } from '../dto/update-progress-record.dto';

@Injectable()
export class ProgressRecordService {
  constructor(
    @InjectRepository(ProgressRecords)
    private readonly progressRecordRepository: Repository<ProgressRecords>,
    @InjectRepository(Patients)
    private readonly patientsRepository: Repository<Patients>,
  ) {}

  async findAll(patientId: number | undefined, actor: AuthenticatedUser) {
    this.assertClinicalRole(actor);
    const query = this.progressRecordRepository
      .createQueryBuilder('record')
      .where('record.deletedAt IS NULL')
      .orderBy('record.recordDate', 'DESC')
      .addOrderBy('record.id', 'DESC');

    if (actor.role !== UserRole.ADMIN) {
      query.innerJoin('record.patient', 'patient')
        .andWhere('patient.deletedAt IS NULL')
        .andWhere('patient.nutritionistId = :nutritionistId', {
          nutritionistId: actor.id,
        });
    }
    if (patientId !== undefined) {
      query.andWhere('record.patientId = :patientId', { patientId });
    }
    return query.getMany();
  }

  async findOne(id: number, actor: AuthenticatedUser): Promise<ProgressRecords> {
    this.assertClinicalRole(actor);
    const query = this.progressRecordRepository
      .createQueryBuilder('record')
      .where('record.id = :id', { id })
      .andWhere('record.deletedAt IS NULL');

    if (actor.role !== UserRole.ADMIN) {
      query.innerJoin('record.patient', 'patient')
        .andWhere('patient.deletedAt IS NULL')
        .andWhere('patient.nutritionistId = :nutritionistId', {
          nutritionistId: actor.id,
        });
    }

    const record = await query.getOne();
    if (!record) {
      throw new NotFoundException('Registro de progreso no encontrado');
    }
    return record;
  }

  async create(dto: CreateProgressRecordDto, actor: AuthenticatedUser) {
    await this.assertPatientAccess(dto.patientId, actor);
    const record = this.progressRecordRepository.create({
      patientId: dto.patientId,
      recordDate: new Date(dto.recordDate),
      weight: dto.weight,
      caloriesConsumed: dto.caloriesConsumed ?? null,
      caloriesTarget: dto.caloriesTarget ?? null,
      satisfactionLevel: dto.satisfactionLevel ?? null,
      notes: dto.notes ?? null,
    });
    return this.progressRecordRepository.save(record);
  }

  async update(
    id: number,
    dto: UpdateProgressRecordDto,
    actor: AuthenticatedUser,
  ) {
    const record = await this.findOne(id, actor);
    if (dto.patientId !== undefined) {
      await this.assertPatientAccess(dto.patientId, actor);
      record.patientId = dto.patientId;
    }
    if (dto.recordDate !== undefined) record.recordDate = new Date(dto.recordDate);
    if (dto.weight !== undefined) record.weight = dto.weight;
    if (dto.caloriesConsumed !== undefined) record.caloriesConsumed = dto.caloriesConsumed;
    if (dto.caloriesTarget !== undefined) record.caloriesTarget = dto.caloriesTarget;
    if (dto.satisfactionLevel !== undefined) record.satisfactionLevel = dto.satisfactionLevel;
    if (dto.notes !== undefined) record.notes = dto.notes;
    return this.progressRecordRepository.save(record);
  }

  private async assertPatientAccess(patientId: number, actor: AuthenticatedUser) {
    this.assertClinicalRole(actor);
    const where = actor.role === UserRole.ADMIN
      ? { id: patientId, deletedAt: IsNull() }
      : { id: patientId, nutritionistId: actor.id, deletedAt: IsNull() };
    const patient = await this.patientsRepository.findOne({ where });
    if (!patient) throw new NotFoundException('Paciente no encontrado');
  }

  async remove(id: number, actor: AuthenticatedUser): Promise<void> {
    const record = await this.findOne(id, actor);
    await this.progressRecordRepository.update(record.id, { deletedAt: new Date() });
  }

  private assertClinicalRole(actor: AuthenticatedUser) {
    if (actor.role !== UserRole.NUTRITIONIST && actor.role !== UserRole.ADMIN) {
      throw new ForbiddenException('No tienes permisos para acceder a recursos clínicos');
    }
  }
}
