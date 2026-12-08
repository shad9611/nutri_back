import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';

import { DietMeals } from '../entities/diet-meal.entity';
import { DietsService } from './diets.service';
import { CreateDietMealDto } from '../dto/create-diet-meal.dto';
import { UpdateDietMealDto } from '../dto/update-diet-meal.dto';
import { PatientPermission } from '../../patients/patient-professional-access.entity';
import { DietChangeAudit } from '../entities/diet-change-audit.entity';

@Injectable()
export class DietMealsService {
  constructor(
    @InjectRepository(DietMeals)
    private readonly mealsRepository: Repository<DietMeals>,
    private readonly dietsService: DietsService,
  ) {}

  async list(dietId: number | undefined, userId: number): Promise<DietMeals[]> {
    if (dietId !== undefined) {
      await this.dietsService.findById(dietId, userId);
    } else {
      const diets = await this.dietsService.list(undefined, userId);
      const dietIds = diets.map((diet) => diet.id);
      if (dietIds.length === 0) return [];
      return this.mealsRepository.find({
        where: {
          diet: { deletedAt: IsNull() },
          dietId: In(dietIds),
        },
        order: { displayOrder: 'ASC', id: 'ASC' },
      });
    }

    return this.mealsRepository.find({
      where: {
        diet: { deletedAt: IsNull() },
        ...(dietId !== undefined ? { dietId } : {}),
      },
      order: { displayOrder: 'ASC', id: 'ASC' },
    });
  }

  async findById(
    id: number,
    userId: number,
    permission: PatientPermission = 'reader',
  ): Promise<DietMeals> {
    const meal = await this.mealsRepository.findOne({
      where: { id, diet: { deletedAt: IsNull() } },
    });

    if (!meal) {
      throw new NotFoundException('Comida no encontrada');
    }

    await this.dietsService.findById(meal.dietId, userId, permission);
    return meal;
  }

  async create(dto: CreateDietMealDto, userId: number): Promise<DietMeals> {
    const diet = await this.dietsService.findById(dto.dietId, userId, 'editor');

    const meal = this.mealsRepository.create({
      dietId: dto.dietId,
      mealTime: dto.mealTime,
      name: dto.name,
      foods: dto.foods,
      calories: dto.calories,
      notes: dto.notes ?? null,
      displayOrder: dto.displayOrder ?? 0,
    });

    return this.mealsRepository.manager.transaction(async (manager) => {
      const saved = await manager.getRepository(DietMeals).save(meal);
      if (diet.status === 'active') {
        await manager.getRepository(DietChangeAudit).save({
          dietId: diet.id,
          changedByUserId: userId,
          changeType: 'meal_created',
          previousValues: {},
          newValues: {
            id: saved.id,
            name: saved.name,
            mealTime: saved.mealTime,
            foods: saved.foods,
            calories: saved.calories,
          },
        });
      }
      return saved;
    });
  }

  async update(
    id: number,
    dto: UpdateDietMealDto,
    userId: number,
  ): Promise<DietMeals> {
    const current = await this.findById(id, userId, 'editor');
    const previousDietId = current.dietId;
    const previousValues = {
      name: current.name,
      mealTime: current.mealTime,
      foods: current.foods,
      calories: current.calories,
      notes: current.notes,
    };
    const previousDiet = await this.dietsService.findById(
      previousDietId,
      userId,
    );

    if (dto.dietId !== undefined) {
      await this.dietsService.findById(dto.dietId, userId, 'editor');
      current.dietId = dto.dietId;
    }

    if (dto.mealTime !== undefined) current.mealTime = dto.mealTime;
    if (dto.name !== undefined) current.name = dto.name;
    if (dto.foods !== undefined) current.foods = dto.foods;
    if (dto.calories !== undefined) current.calories = dto.calories;
    if (dto.notes !== undefined) current.notes = dto.notes;
    if (dto.displayOrder !== undefined) {
      current.displayOrder = dto.displayOrder;
    }

    return this.mealsRepository.manager.transaction(async (manager) => {
      const saved = await manager.getRepository(DietMeals).save(current);
      if (previousDiet.status === 'active') {
        await manager.getRepository(DietChangeAudit).save({
          dietId: previousDietId,
          changedByUserId: userId,
          changeType: 'meal_updated',
          previousValues,
          newValues: { ...dto },
        });
      }
      if (saved.dietId !== previousDietId) {
        const nextDiet = await this.dietsService.findById(saved.dietId, userId);
        if (nextDiet.status === 'active') {
          await manager.getRepository(DietChangeAudit).save({
            dietId: saved.dietId,
            changedByUserId: userId,
            changeType: 'meal_added',
            previousValues: {},
            newValues: { id: saved.id, ...dto },
          });
        }
      }
      return saved;
    });
  }

  async remove(id: number, userId: number): Promise<void> {
    const meal = await this.findById(id, userId, 'editor');
    const diet = await this.dietsService.findById(meal.dietId, userId);
    await this.mealsRepository.manager.transaction(async (manager) => {
      await manager.getRepository(DietMeals).remove(meal);
      if (diet.status === 'active') {
        await manager.getRepository(DietChangeAudit).save({
          dietId: diet.id,
          changedByUserId: userId,
          changeType: 'meal_removed',
          previousValues: {
            id: meal.id,
            name: meal.name,
            mealTime: meal.mealTime,
            foods: meal.foods,
            calories: meal.calories,
          },
          newValues: {},
        });
      }
    });
  }
}
