import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';

import { MealHistory } from '../entities/meal-history.entity';
import { Patients } from '../../patients/patient.entity';
import { CreateMealHistoryDto } from '../dto/create-meal-history.dto';
import { UpdateMealHistoryDto } from '../dto/update-meal-history.dto';
import { PatientAccessService } from '../../patients/patient-access.service';

@Injectable()
export class MealHistoryService {
  constructor(
    @InjectRepository(MealHistory)
    private readonly historyRepository: Repository<MealHistory>,

    @InjectRepository(Patients)
    private readonly patientsRepository: Repository<Patients>,
    private readonly patientAccessService: PatientAccessService,
  ) {}

  async list(
    patientId: number | undefined,
    userId: number,
  ): Promise<MealHistory[]> {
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

    return this.historyRepository.find({
      where: {
        deletedAt: IsNull(),
        patientId: In(accessiblePatientIds),
      },
      relations: { mealHistoryChanges: true },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
  }

  async findById(
    id: number,
    userId: number,
    permission: 'reader' | 'editor' | 'owner' = 'reader',
  ): Promise<MealHistory> {
    const record = await this.historyRepository.findOne({
      where: { id, deletedAt: IsNull() },
      relations: { mealHistoryChanges: true },
    });

    if (!record) {
      throw new NotFoundException(
        'Registro del historial alimenticio no encontrado',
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
    dto: CreateMealHistoryDto,
    userId: number,
  ): Promise<MealHistory> {
    await this.patientAccessService.requirePatientPermission(
      dto.patientId,
      userId,
      'editor',
    );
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

  async update(
    id: number,
    dto: UpdateMealHistoryDto,
    userId: number,
  ): Promise<MealHistory> {
    const current = await this.findById(id, userId, 'editor');

    if (dto.patientId !== undefined) {
      if (dto.patientId !== current.patientId) {
        await this.patientAccessService.requirePatientPermission(
          current.patientId,
          userId,
          'owner',
        );
      }
      await this.patientAccessService.requirePatientPermission(
        dto.patientId,
        userId,
        'editor',
      );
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

  async remove(id: number, userId: number): Promise<void> {
    const record = await this.findById(id, userId, 'editor');

    await this.historyRepository.update(record.id, {
      deletedAt: new Date(),
    });
  }
}
