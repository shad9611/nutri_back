import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import { PatientAccessService } from '../../patients/patient-access.service';
import {
  CreateFoodDto,
  CreateFoodGroupDto,
  UpdateFoodDto,
  UpdateFoodGroupDto,
} from '../dto/nutrition-catalog-write.dto';
import {
  CreateFoodVariantDto,
  ReplaceFoodPortionsDto,
  ReplaceFoodNutrientsDto,
  UpdateFoodVariantDto,
} from '../dto/nutrition-variant-write.dto';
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
  Nutrients,
  NutritionSources,
} from '../entities/nutrition-catalog.entity';
import { NutritionCatalogQueryDto } from '../dto/nutrition-catalog-query.dto';

@Injectable()
export class NutritionCatalogService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly patientAccessService: PatientAccessService,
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

  async createFoodGroup(
    dto: CreateFoodGroupDto,
    userId: number,
  ): Promise<FoodGroups> {
    await this.patientAccessService.requireProfessionalUser(userId);
    return this.dataSource.transaction(async (manager) => {
      await this.requireActiveParentGroup(manager, dto.parentId);
      const repository = manager.getRepository(FoodGroups);
      return repository.save(
        repository.create({
          code: dto.code.trim(),
          name: dto.name.trim(),
          parentId: dto.parentId ?? null,
          description: dto.description?.trim() || null,
          sortOrder: dto.sortOrder ?? 0,
          isActive: true,
        }),
      );
    });
  }

  async updateFoodGroup(
    id: number,
    dto: UpdateFoodGroupDto,
    userId: number,
  ): Promise<FoodGroups> {
    await this.patientAccessService.requireProfessionalUser(userId);
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(FoodGroups);
      const group = await repository.findOne({
        where: { id, isActive: true },
      });
      if (!group) {
        throw new NotFoundException('Grupo de alimentos no encontrado.');
      }

      if (dto.parentId !== undefined) {
        await this.requireActiveParentGroup(manager, dto.parentId, id);
        if (dto.parentId === id) {
          throw new BadRequestException(
            'Un grupo no puede ser su propio grupo superior.',
          );
        }
      }

      Object.assign(group, {
        ...(dto.code !== undefined && { code: dto.code.trim() }),
        ...(dto.name !== undefined && { name: dto.name.trim() }),
        ...(dto.parentId !== undefined && { parentId: dto.parentId }),
        ...(dto.description !== undefined && {
          description: dto.description?.trim() || null,
        }),
        ...(dto.sortOrder !== undefined && { sortOrder: dto.sortOrder }),
      });

      return repository.save(group);
    });
  }

  async removeFoodGroup(id: number, userId: number): Promise<void> {
    await this.patientAccessService.requireProfessionalUser(userId);
    const group = await this.foodGroups.findOne({
      where: { id, isActive: true },
    });
    if (!group) {
      throw new NotFoundException('Grupo de alimentos no encontrado.');
    }

    const activeChildCount = await this.foodGroups.count({
      where: { parentId: id, isActive: true },
    });
    if (activeChildCount > 0) {
      throw new BadRequestException(
        'No se puede desactivar un grupo que todavía tiene subgrupos activos.',
      );
    }

    await this.foodGroups.update(id, { isActive: false });
  }

  async createFood(dto: CreateFoodDto, userId: number): Promise<Foods> {
    await this.patientAccessService.requireProfessionalUser(userId);
    return this.dataSource.transaction(async (manager) => {
      const groupIds = [...new Set(dto.groupIds ?? [])];
      await this.requireActiveGroups(manager, groupIds);

      const foodRepository = manager.getRepository(Foods);
      const food = await foodRepository.save(
        foodRepository.create({
          code: dto.code.trim(),
          name: dto.name.trim(),
          description: dto.description?.trim() || null,
          defaultUnit: dto.defaultUnit?.trim() || 'g',
          isActive: true,
        }),
      );

      await manager.getRepository(FoodVariants).save(
        manager.getRepository(FoodVariants).create({
          foodId: food.id,
          code: `${food.code}-default`,
          name: dto.variantName?.trim() || food.name,
          preparation: null,
          edibleState: null,
          isActive: true,
        }),
      );
      await this.replaceManualGroupAssignments(manager, food.id, groupIds);

      return food;
    });
  }

  async updateFood(
    id: number,
    dto: UpdateFoodDto,
    userId: number,
  ): Promise<Foods> {
    await this.patientAccessService.requireProfessionalUser(userId);
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Foods);
      const food = await repository.findOne({
        where: { id, isActive: true },
      });
      if (!food) {
        throw new NotFoundException('Alimento no encontrado.');
      }
      const previousCode = food.code;
      const previousName = food.name;

      Object.assign(food, {
        ...(dto.code !== undefined && { code: dto.code.trim() }),
        ...(dto.name !== undefined && { name: dto.name.trim() }),
        ...(dto.description !== undefined && {
          description: dto.description?.trim() || null,
        }),
        ...(dto.defaultUnit !== undefined && {
          defaultUnit: dto.defaultUnit.trim(),
        }),
      });
      const updated = await repository.save(food);

      const defaultVariant = await manager.getRepository(FoodVariants).findOne({
        where: { foodId: id, code: `${previousCode}-default` },
      });
      if (defaultVariant) {
        if (dto.code !== undefined) {
          defaultVariant.code = `${updated.code}-default`;
        }
        if (dto.variantName !== undefined) {
          defaultVariant.name = dto.variantName.trim() || updated.name;
        } else if (
          dto.name !== undefined &&
          defaultVariant.name === previousName
        ) {
          defaultVariant.name = updated.name;
        }
        await manager.getRepository(FoodVariants).save(defaultVariant);
      }
      if (dto.groupIds !== undefined) {
        const groupIds = [...new Set(dto.groupIds)];
        await this.requireActiveGroups(manager, groupIds);
        await this.replaceManualGroupAssignments(manager, id, groupIds);
      }

      return updated;
    });
  }

  async removeFood(id: number, userId: number): Promise<void> {
    await this.patientAccessService.requireProfessionalUser(userId);
    const result = await this.foods.update(
      { id, isActive: true },
      { isActive: false },
    );
    if (!result.affected) {
      throw new NotFoundException('Alimento no encontrado.');
    }
  }

  async listNutritionSources(): Promise<NutritionSources[]> {
    return this.dataSource.getRepository(NutritionSources).find({
      order: { name: 'ASC', id: 'ASC' },
    });
  }

  async listNutrientDefinitions(): Promise<Nutrients[]> {
    return this.dataSource.getRepository(Nutrients).find({
      order: { nutrientType: 'ASC', name: 'ASC', id: 'ASC' },
    });
  }

  async createFoodVariant(
    foodId: number,
    dto: CreateFoodVariantDto,
    userId: number,
  ): Promise<FoodVariants> {
    await this.patientAccessService.requireProfessionalUser(userId);
    await this.findActiveFood(foodId);
    const repository = this.foodVariants;
    return repository.save(
      repository.create({
        foodId,
        code: dto.code.trim(),
        name: dto.name.trim(),
        preparation: dto.preparation?.trim() || null,
        edibleState: dto.edibleState?.trim() || null,
        isActive: true,
      }),
    );
  }

  async updateFoodVariant(
    id: number,
    dto: UpdateFoodVariantDto,
    userId: number,
  ): Promise<FoodVariants> {
    await this.patientAccessService.requireProfessionalUser(userId);
    const variant = await this.foodVariants.findOne({
      where: { id, isActive: true },
    });
    if (!variant) {
      throw new NotFoundException('Variante de alimento no encontrada.');
    }
    await this.findActiveFood(variant.foodId);
    Object.assign(variant, {
      ...(dto.code !== undefined && { code: dto.code.trim() }),
      ...(dto.name !== undefined && { name: dto.name.trim() }),
      ...(dto.preparation !== undefined && {
        preparation: dto.preparation?.trim() || null,
      }),
      ...(dto.edibleState !== undefined && {
        edibleState: dto.edibleState?.trim() || null,
      }),
    });
    return this.foodVariants.save(variant);
  }

  async removeFoodVariant(id: number, userId: number): Promise<void> {
    await this.patientAccessService.requireProfessionalUser(userId);
    const variant = await this.foodVariants.findOne({
      where: { id, isActive: true },
    });
    if (!variant) {
      throw new NotFoundException('Variante de alimento no encontrada.');
    }
    await this.foodVariants.update(id, { isActive: false });
  }

  async replaceFoodNutrients(
    variantId: number,
    dto: ReplaceFoodNutrientsDto,
    userId: number,
  ): Promise<FoodNutrientValues[]> {
    await this.patientAccessService.requireProfessionalUser(userId);
    return this.dataSource.transaction(async (manager) => {
      const variant = await manager.getRepository(FoodVariants).findOne({
        where: { id: variantId, isActive: true },
      });
      if (!variant) {
        throw new NotFoundException('Variante de alimento no encontrada.');
      }
      const food = await manager.getRepository(Foods).findOne({
        where: { id: variant.foodId, isActive: true },
      });
      if (!food) {
        throw new NotFoundException('Alimento no encontrado.');
      }

      const source = await manager
        .getRepository(NutritionSources)
        .findOne({ where: { id: dto.sourceId } });
      if (!source) {
        throw new NotFoundException('Fuente nutricional no encontrada.');
      }

      const nutrientIds = dto.nutrients.map((nutrient) => nutrient.nutrientId);
      if (new Set(nutrientIds).size !== nutrientIds.length) {
        throw new BadRequestException(
          'No se puede repetir un nutriente para la misma fuente.',
        );
      }
      const nutrients =
        nutrientIds.length === 0
          ? []
          : await manager.getRepository(Nutrients).find({
              where: { id: In(nutrientIds) },
              select: { id: true },
            });
      if (nutrients.length !== nutrientIds.length) {
        throw new NotFoundException(
          'Uno o más nutrientes no fueron encontrados.',
        );
      }

      const repository = manager.getRepository(FoodNutrientValues);
      await repository.delete({
        foodVariantId: variantId,
        sourceId: source.id,
      });
      if (dto.nutrients.length === 0) {
        return [];
      }

      return repository.save(
        dto.nutrients.map((nutrient) =>
          repository.create({
            foodVariantId: variantId,
            nutrientId: nutrient.nutrientId,
            amount: String(nutrient.amount),
            basisQuantity: String(dto.basisQuantity),
            basisUnit: dto.basisUnit,
            sourceId: source.id,
          }),
        ),
      );
    });
  }

  async replaceFoodPortions(
    variantId: number,
    dto: ReplaceFoodPortionsDto,
    userId: number,
  ): Promise<FoodPortions[]> {
    await this.patientAccessService.requireProfessionalUser(userId);
    return this.dataSource.transaction(async (manager) => {
      const variant = await manager.getRepository(FoodVariants).findOne({
        where: { id: variantId, isActive: true },
      });
      if (!variant) {
        throw new NotFoundException('Variante de alimento no encontrada.');
      }
      const food = await manager.getRepository(Foods).findOne({
        where: { id: variant.foodId, isActive: true },
      });
      if (!food) {
        throw new NotFoundException('Alimento no encontrado.');
      }

      const requestedIds = dto.portions.flatMap((portion) =>
        portion.id === undefined ? [] : [portion.id],
      );
      if (new Set(requestedIds).size !== requestedIds.length) {
        throw new BadRequestException(
          'No se puede repetir una porción en la solicitud.',
        );
      }
      if (dto.portions.filter((portion) => portion.isDefault).length > 1) {
        throw new BadRequestException(
          'Solo se puede establecer una porción predeterminada.',
        );
      }

      const repository = manager.getRepository(FoodPortions);
      const current = await repository.find({
        where: { foodVariantId: variantId, isActive: true },
      });
      const currentById = new Map(
        current.map((portion) => [portion.id, portion]),
      );
      if (requestedIds.some((id) => !currentById.has(id))) {
        throw new BadRequestException(
          'Todas las porciones existentes deben pertenecer a esta variante.',
        );
      }

      const savedIds: number[] = [];
      for (const input of dto.portions) {
        const portion = repository.create({
          ...(input.id !== undefined ? { id: input.id } : {}),
          foodVariantId: variantId,
          code: input.code.trim(),
          name: input.name.trim(),
          quantity: String(input.quantity),
          unit: input.unit.trim(),
          gramsEquivalent: String(input.gramsEquivalent),
          isDefault: input.isDefault,
          isActive: true,
        });
        const saved = await repository.save(portion);
        savedIds.push(saved.id);
      }

      const removedIds = current
        .filter((portion) => !requestedIds.includes(portion.id))
        .map((portion) => portion.id);
      if (removedIds.length > 0) {
        await repository.update({ id: In(removedIds) }, { isActive: false });
      }

      return savedIds.length
        ? repository.find({
            where: { id: In(savedIds), isActive: true },
            order: { isDefault: 'DESC', name: 'ASC', id: 'ASC' },
          })
        : [];
    });
  }

  listFoodGroups(): Promise<FoodGroups[]> {
    return this.foodGroups.find({
      where: { isActive: true },
      order: { sortOrder: 'ASC', id: 'ASC' },
    });
  }

  async findFoodGroup(id: number): Promise<FoodGroups> {
    const group = await this.foodGroups.findOne({
      where: { id, isActive: true },
    });
    if (!group) {
      throw new NotFoundException('Grupo de alimentos no encontrado.');
    }
    return group;
  }

  async listFoods(
    query: NutritionCatalogQueryDto,
  ): Promise<{ items: Foods[]; total: number; page: number; limit: number }> {
    const builder = this.foods
      .createQueryBuilder('food')
      .where('food.isActive = :active', { active: true });

    if (query.search?.trim()) {
      builder.andWhere(
        '(food.name LIKE :search OR food.code LIKE :search OR food.description LIKE :search)',
        {
          search: `%${query.search.trim()}%`,
        },
      );
    }

    if (query.groupId !== undefined) {
      await this.findFoodGroup(query.groupId);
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
      `SELECT food_group.id, food_group.code, food_group.name,
        assignment.assignment_type AS assignmentType,
        assignment.source_id AS sourceId
      FROM food_group_assignments assignment
      INNER JOIN food_groups food_group ON food_group.id = assignment.food_group_id
      WHERE assignment.food_id = ? AND food_group.is_active = 1
      ORDER BY food_group.sort_order ASC, food_group.id ASC`,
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
      where: {
        foodVariantId: In(variants.map((variant) => variant.id)),
        isActive: true,
      },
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

  private async requireActiveParentGroup(
    manager: EntityManager,
    parentId: number | null | undefined,
    groupId?: number,
  ): Promise<void> {
    if (parentId == null) {
      return;
    }
    if (parentId === groupId) {
      throw new BadRequestException(
        'Un grupo no puede ser su propio grupo superior.',
      );
    }

    const groups = manager.getRepository(FoodGroups);
    let parent = await groups.findOne({
      where: { id: parentId, isActive: true },
    });
    if (!parent) {
      throw new NotFoundException('Grupo superior no encontrado.');
    }

    const visited = new Set<number>();
    while (parent.parentId != null) {
      if (parent.id === groupId || visited.has(parent.id)) {
        throw new BadRequestException(
          'La jerarquía de grupos no puede contener ciclos.',
        );
      }
      visited.add(parent.id);
      parent = await groups.findOne({
        where: { id: parent.parentId, isActive: true },
      });
      if (!parent) {
        throw new BadRequestException(
          'La jerarquía contiene un grupo superior inactivo.',
        );
      }
    }
    if (parent.id === groupId) {
      throw new BadRequestException(
        'La jerarquía de grupos no puede contener ciclos.',
      );
    }
  }

  private async requireActiveGroups(
    manager: EntityManager,
    groupIds: number[],
  ): Promise<void> {
    if (groupIds.length === 0) {
      return;
    }
    const groups = await manager.getRepository(FoodGroups).find({
      where: { id: In(groupIds), isActive: true },
      select: { id: true },
    });
    if (groups.length !== groupIds.length) {
      throw new NotFoundException(
        'Uno o más grupos de alimentos no fueron encontrados.',
      );
    }
  }

  private async replaceManualGroupAssignments(
    manager: EntityManager,
    foodId: number,
    groupIds: number[],
  ): Promise<void> {
    const repository = manager.getRepository(FoodGroupAssignments);
    await repository.delete({ foodId, assignmentType: 'manual' });
    if (groupIds.length > 0) {
      await repository.save(
        groupIds.map((foodGroupId) =>
          repository.create({
            foodId,
            foodGroupId,
            assignmentType: 'manual',
            sourceId: null,
          }),
        ),
      );
    }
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
