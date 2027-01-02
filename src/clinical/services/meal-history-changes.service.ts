import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { AuthenticatedUser } from '../../auth/interfaces/authenticated-request';
import { UserRole } from '../../users/user.enums';
import { Patients } from '../../patients/patient.entity';
import { MealHistory } from '../entities/meal-history.entity';
import { MealHistoryChanges } from '../entities/meal-history-change.entity';
import { CreateMealHistoryChangeDto } from '../dto/create-meal-history-change.dto';

@Injectable()
export class MealHistoryChangesService {
  constructor(
    @InjectRepository(MealHistoryChanges)
    private readonly changesRepository: Repository<MealHistoryChanges>,
    @InjectRepository(MealHistory)
    private readonly historyRepository: Repository<MealHistory>,
    @InjectRepository(Patients)
    private readonly patientsRepository: Repository<Patients>,
  ) {}

  async list(mealHistoryId: number, actor: AuthenticatedUser) {
    const record = await this.findHistory(mealHistoryId, actor);
    return this.changesRepository.find({
      where: { mealHistoryId: record.id },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
  }

  async create(
    mealHistoryId: number,
    dto: CreateMealHistoryChangeDto,
    actor: AuthenticatedUser,
  ): Promise<MealHistoryChanges> {
    const record = await this.findHistory(mealHistoryId, actor);
    const change = this.changesRepository.create({
      mealHistoryId: record.id,
      reason: dto.reason,
      description: dto.description ?? null,
      modifiedBy: actor.id,
    });
    return this.changesRepository.save(change);
  }

  private async findHistory(id: number, actor: AuthenticatedUser) {
    if (actor.role !== UserRole.NUTRITIONIST && actor.role !== UserRole.ADMIN) {
      throw new ForbiddenException('No tienes permisos para acceder a recursos clínicos');
    }
    const query = this.historyRepository.createQueryBuilder('history')
      .where('history.id = :id', { id })
      .andWhere('history.deletedAt IS NULL');
    if (actor.role !== UserRole.ADMIN) {
      query.innerJoin('history.patient', 'patient')
        .andWhere('patient.nutritionistId = :nutritionistId', { nutritionistId: actor.id });
    }
    const record = await query.getOne();
    if (!record) throw new NotFoundException('Registro del historial alimenticio no encontrado');
    return record;
  }
}
