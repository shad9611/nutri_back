import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { ProgressRecords } from './entities/progress-record.entity';
import { CreateProgressRecordDto } from './dto/create-progress-record.dto';

@Injectable()
export class ProgressRecordsService {
  constructor(
    @InjectRepository(ProgressRecords)
    private readonly repository: Repository<ProgressRecords>,
  ) {}

  async list(patientId?: number): Promise<ProgressRecords[]> {
    return this.repository.find({
      where: {
        deletedAt: IsNull(),
        ...(patientId !== undefined ? { patientId } : {}),
      },
      order: { recordDate: 'DESC', id: 'DESC' },
    });
  }

  async create(dto: CreateProgressRecordDto): Promise<ProgressRecords> {
    const record = this.repository.create({
      patientId: dto.patientId,
      recordDate: new Date(dto.recordDate),
      weight: dto.weight,
      caloriesConsumed: dto.caloriesConsumed ?? null,
      caloriesTarget: dto.caloriesTarget ?? null,
      satisfactionLevel: dto.satisfactionLevel ?? null,
      notes: dto.notes ?? null,
    });

    return this.repository.save(record);
  }

  async remove(id: number): Promise<void> {
    const record = await this.repository.findOne({
      where: { id, deletedAt: IsNull() },
    });

    if (!record) {
      throw new NotFoundException('Registro de progreso no encontrado');
    }

    await this.repository.update(id, {
      deletedAt: new Date(),
    });
  }
}
