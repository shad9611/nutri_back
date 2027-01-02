import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { AuthenticatedUser } from '../../auth/interfaces/authenticated-request';
import { UserRole } from '../../users/user.enums';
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

  async list(patientId: number | undefined, actor: AuthenticatedUser) {
    this.assertClinicalRole(actor);
    const query = this.historyRepository.createQueryBuilder('history')
      .where('history.deletedAt IS NULL')
      .orderBy('history.createdAt', 'DESC')
      .addOrderBy('history.id', 'DESC');

    if (actor.role !== UserRole.ADMIN) {
      query.innerJoin('history.patient', 'patient')
        .andWhere('patient.deletedAt IS NULL')
        .andWhere('patient.nutritionistId = :nutritionistId', { nutritionistId: actor.id });
    }
    if (patientId !== undefined) query.andWhere('history.patientId = :patientId', { patientId });
    return query.leftJoinAndSelect('history.mealHistoryChanges', 'changes').getMany();
  }

  async findById(id: number, actor: AuthenticatedUser): Promise<MealHistory> {
    this.assertClinicalRole(actor);
    const query = this.historyRepository.createQueryBuilder('history')
      .leftJoinAndSelect('history.mealHistoryChanges', 'changes')
      .where('history.id = :id', { id })
      .andWhere('history.deletedAt IS NULL');
    if (actor.role !== UserRole.ADMIN) {
      query.innerJoin('history.patient', 'patient')
        .andWhere('patient.deletedAt IS NULL')
        .andWhere('patient.nutritionistId = :nutritionistId', { nutritionistId: actor.id });
    }
    const record = await query.getOne();
    if (!record) throw new NotFoundException('Registro del historial alimenticio no encontrado');
    return record;
  }

  async create(dto: CreateMealHistoryDto, actor: AuthenticatedUser): Promise<MealHistory> {
    await this.assertPatientAccess(dto.patientId, actor);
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

  async update(id: number, dto: UpdateMealHistoryDto, actor: AuthenticatedUser) {
    const current = await this.findById(id, actor);
    if (dto.patientId !== undefined) {
      await this.assertPatientAccess(dto.patientId, actor);
      current.patientId = dto.patientId;
    }
    if (dto.name !== undefined) current.name = dto.name;
    if (dto.mealTime !== undefined) current.mealTime = dto.mealTime;
    if (dto.foods !== undefined) current.foods = dto.foods;
    if (dto.calories !== undefined) current.calories = dto.calories;
    if (dto.notes !== undefined) current.notes = dto.notes;
    return this.historyRepository.save(current);
  }

  async remove(id: number, actor: AuthenticatedUser): Promise<void> {
    const record = await this.findById(id, actor);
    await this.historyRepository.update(record.id, { deletedAt: new Date() });
  }

  private async assertPatientAccess(patientId: number, actor: AuthenticatedUser) {
    this.assertClinicalRole(actor);
    const where = actor.role === UserRole.ADMIN
      ? { id: patientId, deletedAt: IsNull() }
      : { id: patientId, nutritionistId: actor.id, deletedAt: IsNull() };
    const patient = await this.patientsRepository.findOne({ where });
    if (!patient) throw new NotFoundException('Paciente no encontrado');
  }

  private assertClinicalRole(actor: AuthenticatedUser) {
    if (actor.role !== UserRole.NUTRITIONIST && actor.role !== UserRole.ADMIN) {
      throw new ForbiddenException('No tienes permisos para acceder a recursos clínicos');
    }
  }
}
