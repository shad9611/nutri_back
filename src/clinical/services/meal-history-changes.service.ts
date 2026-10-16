import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';

import { MealHistory } from '../entities/meal-history.entity';
import { MealHistoryChanges } from '../entities/meal-history-change.entity';
import { CreateMealHistoryChangeDto } from '../dto/create-meal-history-change.dto';
import { PatientAccessService } from '../../patients/patient-access.service';

@Injectable()
export class MealHistoryChangesService {
  constructor(
    @InjectRepository(MealHistoryChanges)
    private readonly changesRepository: Repository<MealHistoryChanges>,

    @InjectRepository(MealHistory)
    private readonly historyRepository: Repository<MealHistory>,
    private readonly patientAccessService: PatientAccessService,
  ) {}

  async list(
    mealHistoryId: number,
    userId: number,
  ): Promise<MealHistoryChanges[]> {
    const record = await this.historyRepository.findOne({
      where: {
        id: mealHistoryId,
        deletedAt: IsNull(),
      },
    });

    if (!record) {
      throw new NotFoundException(
        'Registro del historial alimenticio no encontrado',
      );
    }
    await this.patientAccessService.requirePatientPermission(
      record.patientId,
      userId,
      'reader',
    );

    return this.changesRepository.find({
      where: { mealHistoryId },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
  }

  async create(
    mealHistoryId: number,
    dto: CreateMealHistoryChangeDto,
    userId: number,
  ): Promise<MealHistoryChanges> {
    const record = await this.historyRepository.findOne({
      where: {
        id: mealHistoryId,
        deletedAt: IsNull(),
      },
    });

    if (!record) {
      throw new NotFoundException(
        'Registro del historial alimenticio no encontrado',
      );
    }
    await this.patientAccessService.requirePatientPermission(
      record.patientId,
      userId,
      'editor',
    );

    const change = this.changesRepository.create({
      mealHistoryId,
      reason: dto.reason,
      description: dto.description ?? null,
      modifiedBy: dto.modifiedBy ?? null,
    });

    return this.changesRepository.save(change);
  }
}
