import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';
import { Patients } from '../../patients/patient.entity';
import { ProgressRecords } from '../entities/progress-record.entity';
import { CreateProgressRecordDto } from '../dto/create-progress-record.dto';
import { UpdateProgressRecordDto } from '../dto/update-progress-record.dto';
import { PatientAccessService } from '../../patients/patient-access.service';

@Injectable()
export class ProgressRecordService {
  constructor(
    @InjectRepository(ProgressRecords)
    private readonly progressRecordRepository: Repository<ProgressRecords>,
    @InjectRepository(Patients)
    private readonly patientsRepository: Repository<Patients>,
    private readonly patientAccessService: PatientAccessService,
  ) {}

  async findAll(
    patientId: number | undefined,
    userId: number,
  ): Promise<ProgressRecords[]> {
    const accessiblePatientIds =
      patientId === undefined
        ? await this.patientAccessService.accessiblePatientIds(userId)
        : [patientId];
    if (patientId !== undefined) {
      await this.patientAccessService.requirePatientPermission(
        patientId,
        userId,
        'reader',
      );
    }
    if (accessiblePatientIds.length === 0) return [];

    return this.progressRecordRepository.find({
      where: {
        deletedAt: IsNull(),
        patientId: In(accessiblePatientIds),
      },
      order: {
        recordDate: 'DESC',
        id: 'DESC',
      },
    });
  }

  async findOne(
    id: number,
    userId: number,
    permission: 'reader' | 'editor' | 'owner' = 'reader',
  ): Promise<ProgressRecords> {
    const record = await this.progressRecordRepository.findOne({
      where: {
        id,
        deletedAt: IsNull(),
      },
    });

    if (!record) {
      throw new NotFoundException(
        `No se encontró el registro de progreso con ID ${id}`,
      );
    }

    await this.patientAccessService.requirePatientPermission(
      record.patientId,
      userId,
      permission,
    );
    return record;
  }

  async create(
    dto: CreateProgressRecordDto,
    userId: number,
  ): Promise<ProgressRecords> {
    await this.patientAccessService.requirePatientPermission(
      dto.patientId,
      userId,
      'editor',
    );
    await this.assertPatientExists(dto.patientId);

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
    userId: number,
  ): Promise<ProgressRecords> {
    const record = await this.findOne(id, userId, 'editor');

    if (dto.patientId !== undefined) {
      if (dto.patientId !== record.patientId) {
        await this.patientAccessService.requirePatientPermission(
          record.patientId,
          userId,
          'owner',
        );
      }
      await this.patientAccessService.requirePatientPermission(
        dto.patientId,
        userId,
        'editor',
      );
      await this.assertPatientExists(dto.patientId);
      record.patientId = dto.patientId;
    }

    if (dto.recordDate !== undefined) {
      record.recordDate = new Date(dto.recordDate);
    }
    if (dto.weight !== undefined) record.weight = dto.weight;
    if (dto.caloriesConsumed !== undefined) {
      record.caloriesConsumed = dto.caloriesConsumed;
    }
    if (dto.caloriesTarget !== undefined) {
      record.caloriesTarget = dto.caloriesTarget;
    }
    if (dto.satisfactionLevel !== undefined) {
      record.satisfactionLevel = dto.satisfactionLevel;
    }
    if (dto.notes !== undefined) record.notes = dto.notes;

    return this.progressRecordRepository.save(record);
  }

  private async assertPatientExists(patientId: number): Promise<void> {
    const patient = await this.patientsRepository.findOne({
      where: { id: patientId, deletedAt: IsNull() },
    });

    if (!patient) {
      throw new NotFoundException('Paciente no encontrado');
    }
  }

  async remove(id: number, userId: number): Promise<void> {
    const record = await this.findOne(id, userId, 'editor');

    await this.progressRecordRepository.update(record.id, {
      deletedAt: new Date(),
    });
  }
}
