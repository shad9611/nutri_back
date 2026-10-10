import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';

import { MealHistory } from '../entities/meal-history.entity';
import { Patients } from '../../patients/patient.entity';
import { CreateMealHistoryDto } from '../dto/create-meal-history.dto';
import { UpdateMealHistoryDto } from '../dto/update-meal-history.dto';

@Injectable()
export class MealHistoryService {
  constructor(
    @InjectRepository(MealHistory)
    private readonly historyRepository: Repository<MealHistory>,

    @InjectRepository(Patients)
    private readonly patientsRepository: Repository<Patients>,
  ) {}

  async list(patientId?: number): Promise<MealHistory[]> {
    return this.historyRepository.find({
      where: {
        deletedAt: IsNull(),
        ...(patientId !== undefined ? { patientId } : {}),
      },
      relations: { mealHistoryChanges: true },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
  }

  async findById(id: number): Promise<MealHistory> {
    const record = await this.historyRepository.findOne({
      where: { id, deletedAt: IsNull() },
      relations: { mealHistoryChanges: true },
    });

    if (!record) {
      throw new NotFoundException(
        'Registro del historial alimenticio no encontrado',
      );
    }

    return record;
  }

  async create(dto: CreateMealHistoryDto): Promise<MealHistory> {
    const patient = await this.patientsRepository.findOne({
      where: {
        id: dto.patientId,
        deletedAt: IsNull(),
      },
    });

    if (!patient) {
      throw new NotFoundException('Paciente no encontrado');
    }

    const record = this.historyRepository.create({
      patientId: dto.patientId,
      name: dto.name,
      mealTime: dto.mealTime,
      foods: dto.foods,
      calories: dto.calories,
      notes: dto.notes ?? null,
    });

    return this.historyRepository.save(record);
  }

  async update(id: number, dto: UpdateMealHistoryDto): Promise<MealHistory> {
    const current = await this.findById(id);

    if (dto.patientId !== undefined) {
      const patient = await this.patientsRepository.findOne({
        where: {
          id: dto.patientId,
          deletedAt: IsNull(),
        },
      });

      if (!patient) {
        throw new NotFoundException('Paciente no encontrado');
      }

      current.patientId = dto.patientId;
    }

    if (dto.name !== undefined) current.name = dto.name;
    if (dto.mealTime !== undefined) current.mealTime = dto.mealTime;
    if (dto.foods !== undefined) current.foods = dto.foods;
    if (dto.calories !== undefined) current.calories = dto.calories;
    if (dto.notes !== undefined) current.notes = dto.notes;

    return this.historyRepository.save(current);
  }

  async remove(id: number): Promise<void> {
    const record = await this.findById(id);

    await this.historyRepository.update(record.id, {
      deletedAt: new Date(),
    });
  }
}
