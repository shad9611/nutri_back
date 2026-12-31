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

  async getFoodDetails(foodId: number) {
    const food = await this.foods.findOne({
      where: { id: foodId, isActive: true },
    });
    if (!food) throw new NotFoundException('Alimento no encontrado.');

    const [groups, variants, nutrients] = await Promise.all([
      this.foods.query(
        `SELECT food_group.id, food_group.code, food_group.name
         FROM food_group_assignments assignment
         INNER JOIN food_groups food_group ON food_group.id = assignment.food_group_id
         WHERE assignment.food_id = ? AND food_group.is_active = 1
         ORDER BY food_group.sort_order, food_group.id`,
        [foodId],
      ) as Promise<{ id: number; code: string; name: string }[]>,
      this.variants.find({
        where: { foodId, isActive: true },
        order: { name: 'ASC', id: 'ASC' },
      }),
      this.foods.query(
        `SELECT variant.id AS foodVariantId, nutrient.id AS nutrientId,
                nutrient.code AS nutrientCode, nutrient.unit AS nutrientUnit,
                value.amount AS amount, value.basis_quantity AS basisQuantity,
                value.basis_unit AS basisUnit, source.id AS sourceId,
                source.code AS sourceCode, source.name AS sourceName
         FROM food_nutrient_values value
         INNER JOIN food_variants variant ON variant.id = value.food_variant_id
         INNER JOIN nutrients nutrient ON nutrient.id = value.nutrient_id
         INNER JOIN nutrition_sources source ON source.id = value.source_id
         WHERE variant.food_id = ? AND variant.is_active = 1
         ORDER BY variant.id, nutrient.code, source.id`,
        [foodId],
      ) as Promise<
        {
          foodVariantId: number;
          nutrientId: number;
          nutrientCode: string;
          nutrientUnit: string;
          amount: string;
          basisQuantity: string;
          basisUnit: string;
          sourceId: number;
          sourceCode: string;
          sourceName: string;
        }[]
      >,
    ]);
    const variantIds = variants.map((variant) => variant.id);
    const portions = variantIds.length
      ? await this.portions.find({
          where: { foodVariantId: In(variantIds), isActive: true },
          order: { foodVariantId: 'ASC', isDefault: 'DESC', name: 'ASC' },
        })
      : [];
    const nutrientsByVariant = new Map<number, typeof nutrients>();
    const portionsByVariant = new Map<number, typeof portions>();
    for (const value of nutrients) {
      const group = nutrientsByVariant.get(value.foodVariantId) ?? [];
      group.push(value);
      nutrientsByVariant.set(value.foodVariantId, group);
    }
    for (const value of portions) {
      const group = portionsByVariant.get(value.foodVariantId) ?? [];
      group.push(value);
      portionsByVariant.set(value.foodVariantId, group);
    }
    return {
      ...food,
      groups,
      variants: variants.map((variant) => ({
        ...variant,
        nutrients: nutrientsByVariant.get(variant.id) ?? [],
        portions: portionsByVariant.get(variant.id) ?? [],
      })),
    };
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
