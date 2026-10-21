import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import {
  ExchangeSystems,
  FoodExchangeItems,
  FoodExchanges,
  FoodGroupAssignments,
  FoodGroups,
  FoodNutrientValues,
  FoodPortions,
  FoodVariants,
  Foods,
} from '../entities/nutrition-catalog.entity';
import { NutritionCatalogQueryDto } from '../dto/nutrition-catalog-query.dto';

@Injectable()
export class NutritionCatalogService {
  constructor(
    @InjectRepository(FoodGroups)
    private readonly foodGroups: Repository<FoodGroups>,
    @InjectRepository(Foods)
    private readonly foods: Repository<Foods>,
    @InjectRepository(FoodVariants)
    private readonly foodVariants: Repository<FoodVariants>,
    @InjectRepository(FoodGroupAssignments)
    private readonly groupAssignments: Repository<FoodGroupAssignments>,
    @InjectRepository(FoodNutrientValues)
    private readonly nutrientValues: Repository<FoodNutrientValues>,
    @InjectRepository(FoodPortions)
    private readonly foodPortions: Repository<FoodPortions>,
    @InjectRepository(ExchangeSystems)
    private readonly exchangeSystems: Repository<ExchangeSystems>,
    @InjectRepository(FoodExchanges)
    private readonly foodExchanges: Repository<FoodExchanges>,
    @InjectRepository(FoodExchangeItems)
    private readonly foodExchangeItems: Repository<FoodExchangeItems>,
  ) {}

  listFoodGroups(): Promise<FoodGroups[]> {
    return this.foodGroups.find({
      where: { isActive: true },
      order: { sortOrder: 'ASC', id: 'ASC' },
    });
  }

  async listFoods(
    query: NutritionCatalogQueryDto,
  ): Promise<{ items: Foods[]; total: number; page: number; limit: number }> {
    const builder = this.foods
      .createQueryBuilder('food')
      .where('food.isActive = :active', { active: true });

    if (query.search?.trim()) {
      builder.andWhere('food.name LIKE :search', {
        search: `%${query.search.trim()}%`,
      });
    }

    if (query.groupId !== undefined) {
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
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();
    return { items, total, page: query.page, limit: query.limit };
  }

  async findFoodDetails(id: number): Promise<Record<string, unknown>> {
    const food = await this.findActiveFood(id);
    const groups = await this.groupAssignments.query<
      {
        id: number;
        code: string;
        name: string;
        assignmentType: string;
        sourceId: number | null;
      }[]
    >(
      `SELECT groups.id, groups.code, groups.name,
        assignment.assignment_type AS assignmentType,
        assignment.source_id AS sourceId
      FROM food_group_assignments assignment
      INNER JOIN food_groups groups ON groups.id = assignment.food_group_id
      WHERE assignment.food_id = ? AND groups.is_active = 1
      ORDER BY groups.sort_order ASC, groups.id ASC`,
      [id],
    );
    const variants = await this.listVariants(id);
    const [nutrients, portions] = await Promise.all([
      this.listNutrients(id),
      this.listPortions(id),
    ]);

    return {
      ...food,
      groups,
      variants: variants.map((variant) => ({
        ...variant,
        nutrients: nutrients.filter(
          (nutrient) => nutrient.foodVariantId === variant.id,
        ),
        portions: portions.filter(
          (portion) => portion.foodVariantId === variant.id,
        ),
      })),
    };
  }

  async listVariants(foodId: number): Promise<FoodVariants[]> {
    await this.findActiveFood(foodId);
    return this.foodVariants.find({
      where: { foodId, isActive: true },
      order: { name: 'ASC', id: 'ASC' },
    });
  }

  async listNutrients(foodId: number): Promise<Record<string, unknown>[]> {
    await this.findActiveFood(foodId);

    return this.nutrientValues.query(
      `SELECT
        variant.id AS foodVariantId,
        variant.name AS foodVariantName,
        nutrient.id AS nutrientId,
        nutrient.code AS nutrientCode,
        nutrient.name AS nutrientName,
        nutrient.unit AS nutrientUnit,
        value.amount AS amount,
        value.basis_quantity AS basisQuantity,
        value.basis_unit AS basisUnit,
        source.id AS sourceId,
        source.code AS sourceCode,
        source.name AS sourceName,
        source.version AS sourceVersion
      FROM food_nutrient_values value
      INNER JOIN food_variants variant ON variant.id = value.food_variant_id
      INNER JOIN nutrients nutrient ON nutrient.id = value.nutrient_id
      INNER JOIN nutrition_sources source ON source.id = value.source_id
      WHERE variant.food_id = ? AND variant.is_active = 1
      ORDER BY variant.id ASC, nutrient.code ASC, source.id ASC`,
      [foodId],
    );
  }

  async listPortions(foodId: number): Promise<FoodPortions[]> {
    await this.findActiveFood(foodId);
    const variants = await this.foodVariants.find({
      where: { foodId, isActive: true },
      select: { id: true },
    });
    if (variants.length === 0) {
      return [];
    }
    return this.foodPortions.find({
      where: { foodVariantId: In(variants.map((variant) => variant.id)) },
      order: { foodVariantId: 'ASC', isDefault: 'DESC', name: 'ASC' },
    });
  }

  async listPublishedExchangeSystems(): Promise<ExchangeSystems[]> {
    return this.exchangeSystems.find({
      where: { status: 'published' },
      order: { code: 'ASC', version: 'DESC' },
    });
  }

  async listExchanges(systemId: number): Promise<FoodExchanges[]> {
    await this.findPublishedExchangeSystem(systemId);
    return this.foodExchanges.find({
      where: { exchangeSystemId: systemId },
      order: { code: 'ASC', id: 'ASC' },
    });
  }

  async listExchangeItems(exchangeId: number): Promise<FoodExchangeItems[]> {
    const exchange = await this.foodExchanges.findOne({
      where: { id: exchangeId },
    });

    if (!exchange) {
      throw new NotFoundException('Grupo de equivalentes no encontrado.');
    }

    await this.findPublishedExchangeSystem(exchange.exchangeSystemId);
    return this.foodExchangeItems.find({
      where: { foodExchangeId: exchangeId },
      order: { id: 'ASC' },
    });
  }

  private async findActiveFood(id: number): Promise<Foods> {
    const food = await this.foods.findOne({
      where: { id, isActive: true },
    });
    if (!food) {
      throw new NotFoundException('Alimento no encontrado.');
    }
    return food;
  }

  private async findPublishedExchangeSystem(
    id: number,
  ): Promise<ExchangeSystems> {
    const system = await this.exchangeSystems.findOne({
      where: { id, status: 'published' },
    });
    if (!system) {
      throw new NotFoundException('Edición publicada no encontrada.');
    }
    return system;
  }
}
