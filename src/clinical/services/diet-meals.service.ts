import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';

import { DietMeals } from '../entities/diet-meal.entity';
import { DietsService } from './diets.service';
import { CreateDietMealDto } from '../dto/create-diet-meal.dto';
import { UpdateDietMealDto } from '../dto/update-diet-meal.dto';
import { PatientPermission } from '../../patients/patient-professional-access.entity';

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
    await this.dietsService.findById(dto.dietId, userId, 'editor');

    const meal = this.mealsRepository.create({
      dietId: dto.dietId,
      mealTime: dto.mealTime,
      name: dto.name,
      foods: dto.foods,
      calories: dto.calories,
      notes: dto.notes ?? null,
      displayOrder: dto.displayOrder ?? 0,
    });

    return this.mealsRepository.save(meal);
  }

  async update(
    id: number,
    dto: UpdateDietMealDto,
    userId: number,
  ): Promise<DietMeals> {
    const current = await this.findById(id, userId, 'editor');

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

    return this.mealsRepository.save(current);
  }

  async remove(id: number, userId: number): Promise<void> {
    const meal = await this.findById(id, userId, 'editor');
    await this.mealsRepository.remove(meal);
  }
}
