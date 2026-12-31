import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { NutritionCatalogQueryDto } from '../dto/nutrition-catalog-query.dto';
import {
  FoodGroupAssignments,
  FoodGroups,
  FoodPortions,
  Foods,
  FoodVariants,
} from '../entities/nutrition-catalog.entity';

@Injectable()
export class NutritionCatalogReaderService {
  constructor(
    @InjectRepository(Foods) private readonly foods: Repository<Foods>,
    @InjectRepository(FoodGroups)
    private readonly groups: Repository<FoodGroups>,
    @InjectRepository(FoodVariants)
    private readonly variants: Repository<FoodVariants>,
    @InjectRepository(FoodPortions)
    private readonly portions: Repository<FoodPortions>,
  ) {}

  async listFoods(query: NutritionCatalogQueryDto) {
    const builder = this.foods
      .createQueryBuilder('food')
      .where('food.isActive = :active', { active: true });
    const search = query.search?.trim();
    if (search) {
      builder.andWhere(
        '(food.name LIKE :search OR food.code LIKE :search OR food.description LIKE :search)',
        { search: `%${search}%` },
      );
    }
    if (query.groupId !== undefined) {
      await this.findGroup(query.groupId);
      builder
        .innerJoin(
          FoodGroupAssignments,
          'assignment',
          'assignment.foodId = food.id',
        )
        .andWhere('assignment.foodGroupId = :groupId', {
          groupId: query.groupId,
        });
    }
    const [items, total] = await builder
      .distinct(true)
      .orderBy('food.name', 'ASC')
      .addOrderBy('food.id', 'ASC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();
    return { items, total, page: query.page, limit: query.limit };
  }

  listGroups() {
    return this.groups.find({
      where: { isActive: true },
      order: { sortOrder: 'ASC', id: 'ASC' },
    });
  }

  async listPortions(foodId: number) {
    const food = await this.foods.findOne({
      where: { id: foodId, isActive: true },
    });
    if (!food) throw new NotFoundException('Alimento no encontrado.');
    const variants = await this.variants.find({
      where: { foodId, isActive: true },
      select: { id: true },
    });
    if (!variants.length) return [];
    return this.portions.find({
      where: {
        foodVariantId: In(variants.map((variant) => variant.id)),
        isActive: true,
      },
      order: { foodVariantId: 'ASC', isDefault: 'DESC', name: 'ASC' },
    });
  }

  private async findGroup(id: number) {
    const group = await this.groups.findOne({ where: { id, isActive: true } });
    if (!group)
      throw new NotFoundException('Grupo de alimentos no encontrado.');
    return group;
  }
}
