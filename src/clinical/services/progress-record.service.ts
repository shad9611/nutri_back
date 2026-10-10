/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { Patients } from '../../patients/patient.entity';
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

  async findAll(patientId?: number): Promise<ProgressRecords[]> {
    return this.progressRecordRepository.find({
      where: {
        deletedAt: IsNull(),
        ...(patientId !== undefined ? { patientId } : {}),
      },
      order: {
        recordDate: 'DESC',
        id: 'DESC',
      },
    });
  }

  async findOne(id: number): Promise<ProgressRecords> {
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

    return record;
  }

  async create(dto: CreateProgressRecordDto): Promise<ProgressRecords> {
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
  ): Promise<ProgressRecords> {
    const record = await this.findOne(id);

    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    if (dto.patientId !== undefined) {
      await this.assertPatientExists(dto.patientId);
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      record.patientId = dto.patientId;
    }

    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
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

  async remove(id: number): Promise<void> {
    const record = await this.findOne(id);

    await this.progressRecordRepository.update(record.id, {
      deletedAt: new Date(),
    });
  }
}
