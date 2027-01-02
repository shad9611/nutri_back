import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';
import { AuthenticatedUser } from '../../auth/interfaces/authenticated-request';
import { DietMeals } from '../entities/diet-meal.entity';
import { DietsService } from './diets.service';
import { CreateDietMealDto } from '../dto/create-diet-meal.dto';
import { UpdateDietMealDto } from '../dto/update-diet-meal.dto';

@Injectable()
export class DietMealsService {
  constructor(
    @InjectRepository(DietMeals)
    private readonly mealsRepository: Repository<DietMeals>,
    private readonly dietsService: DietsService,
  ) {}

  async list(dietId: number | undefined, actor: AuthenticatedUser) {
    const diets = await this.dietsService.list(dietId, actor);
    const allowedDietIds = diets.map((diet) => diet.id);
    if (!allowedDietIds.length) return [];
    return this.mealsRepository.find({
      where: {
        diet: { deletedAt: IsNull() },
        dietId: In(allowedDietIds),
      },
      order: { displayOrder: 'ASC', id: 'ASC' },
    });
  }

  async findById(id: number, actor: AuthenticatedUser): Promise<DietMeals> {
    const meal = await this.mealsRepository.findOne({
      where: { id, diet: { deletedAt: IsNull() } },
    });
    if (!meal) throw new NotFoundException('Comida no encontrada');
    await this.dietsService.findById(meal.dietId, actor);
    return meal;
  }

  async create(dto: CreateDietMealDto, actor: AuthenticatedUser): Promise<DietMeals> {
    await this.dietsService.findById(dto.dietId, actor);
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

  async update(id: number, dto: UpdateDietMealDto, actor: AuthenticatedUser) {
    const current = await this.findById(id, actor);
    if (dto.dietId !== undefined) {
      await this.dietsService.findById(dto.dietId, actor);
      current.dietId = dto.dietId;
    }
    if (dto.mealTime !== undefined) current.mealTime = dto.mealTime;
    if (dto.name !== undefined) current.name = dto.name;
    if (dto.foods !== undefined) current.foods = dto.foods;
    if (dto.calories !== undefined) current.calories = dto.calories;
    if (dto.notes !== undefined) current.notes = dto.notes;
    if (dto.displayOrder !== undefined) current.displayOrder = dto.displayOrder;
    return this.mealsRepository.save(current);
  }

  async remove(id: number, actor: AuthenticatedUser): Promise<void> {
    const meal = await this.findById(id, actor);
    await this.mealsRepository.remove(meal);
  }
}
