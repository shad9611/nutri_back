import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, EntityManager, IsNull } from 'typeorm';
import {
  UpdateDietMealItemDto,
  PlanDietMealItemDto,
  UpsertDietNutritionTargetDto,
} from '../dto/plan-diet-meal-item.dto';
import {
  DietItemNutrientSnapshots,
  DietMealItems,
  DietNutritionTargets,
} from '../entities/diet-planning.entity';
import { DietMeals } from '../entities/diet-meal.entity';
import { Diets } from '../entities/diet.entity';
import {
  ExchangeSystems,
  FoodExchangeItems,
  FoodExchanges,
  FoodNutrientValues,
  FoodPortions,
  FoodVariants,
  Foods,
} from '../entities/nutrition-catalog.entity';
import { DietNutritionCalculatorService } from './diet-nutrition-calculator.service';
import { PatientAccessService } from '../../patients/patient-access.service';
import { PatientPermission } from '../../patients/patient-professional-access.entity';

type ItemUnit = PlanDietMealItemDto['unit'];

interface ResolvedQuantity {
  quantity: number;
  unit: ItemUnit;
  quantityGrams: number;
  foodPortionId: number | null;
  exchangeItemId: number | null;
}

interface SummaryRow {
  dietMealId: number;
  mealName: string;
  nutrientId: number;
  nutrientCode: string;
  nutrientName: string;
  nutrientUnit: string;
  amount: string | number;
}

@Injectable()
export class DietPlanningService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly calculator: DietNutritionCalculatorService,
    private readonly patientAccessService: PatientAccessService,
  ) {}

  async addItem(
    dietId: number,
    mealId: number,
    userId: number,
    dto: PlanDietMealItemDto,
  ): Promise<Record<string, unknown>> {
    return this.dataSource.transaction(async (manager) => {
      await this.requireDietPermission(manager, dietId, userId, 'editor');
      await this.requireEditableMeal(manager, dietId, mealId);
      const variant = await this.requireActiveVariant(
        manager,
        dto.foodVariantId,
      );
      const resolved = await this.resolveQuantity(manager, dto, variant.id);
      const sourceId = await this.resolveSource(
        manager,
        variant.id,
        dto.nutritionSourceId,
      );
      const values = await this.getNutrientValues(
        manager,
        variant.id,
        sourceId,
      );
      const calculated = this.calculator.calculate(
        resolved.quantityGrams,
        values,
      );
      const itemRepository = manager.getRepository(DietMealItems);
      const item = await itemRepository.save(
        itemRepository.create({
          dietMealId: mealId,
          foodVariantId: variant.id,
          foodPortionId: resolved.foodPortionId,
          quantity: String(resolved.quantity),
          unit: resolved.unit,
          quantityGrams: String(resolved.quantityGrams),
          exchangeItemId: resolved.exchangeItemId,
          notes: dto.notes ?? null,
          sortOrder: dto.sortOrder ?? 0,
        }),
      );

      await this.saveSnapshots(manager, item.id, calculated);
      return this.loadItem(manager, item.id);
    });
  }

  async updateItem(
    id: number,
    userId: number,
    dto: UpdateDietMealItemDto,
  ): Promise<Record<string, unknown>> {
    return this.dataSource.transaction(async (manager) => {
      const itemRepository = manager.getRepository(DietMealItems);
      const current = await itemRepository.findOne({ where: { id } });
      if (!current) {
        throw new NotFoundException('Alimento de la comida no encontrado.');
      }

      const meal = await this.requireEditableMeal(
        manager,
        undefined,
        current.dietMealId,
      );
      await this.requireDietPermission(manager, meal.dietId, userId, 'editor');
      const compositionChanged =
        dto.foodVariantId !== undefined ||
        dto.quantity !== undefined ||
        dto.unit !== undefined ||
        dto.foodPortionId !== undefined ||
        dto.exchangeItemId !== undefined ||
        dto.nutritionSourceId !== undefined;
      if (!compositionChanged) {
        if (dto.notes !== undefined) current.notes = dto.notes;
        if (dto.sortOrder !== undefined) current.sortOrder = dto.sortOrder;
        await itemRepository.save(current);
        return this.loadItem(manager, current.id);
      }

      const variantId = dto.foodVariantId ?? current.foodVariantId;
      const variant = await this.requireActiveVariant(manager, variantId);
      const unitChanged = dto.unit !== undefined && dto.unit !== current.unit;
      const portionId =
        dto.foodPortionId !== undefined
          ? dto.foodPortionId
          : unitChanged
            ? null
            : current.foodPortionId;
      const exchangeItemId =
        dto.exchangeItemId !== undefined
          ? dto.exchangeItemId
          : unitChanged
            ? null
            : current.exchangeItemId;
      const unit = dto.unit ?? (current.unit as ItemUnit);
      const resolved = await this.resolveQuantity(
        manager,
        {
          foodVariantId: variantId,
          quantity: dto.quantity ?? Number(current.quantity),
          unit,
          foodPortionId: portionId,
          exchangeItemId,
        },
        variant.id,
      );
      const snapshots = await manager
        .getRepository(DietItemNutrientSnapshots)
        .find({ where: { dietMealItemId: current.id } });
      const existingSourceId =
        snapshots.length > 0
          ? this.requireSingleSource(
              snapshots.map((snapshot) => snapshot.sourceId),
            )
          : undefined;
      Object.assign(current, {
        foodVariantId: variant.id,
        foodPortionId: resolved.foodPortionId,
        quantity: String(resolved.quantity),
        unit: resolved.unit,
        quantityGrams: String(resolved.quantityGrams),
        exchangeItemId: resolved.exchangeItemId,
        ...(dto.notes !== undefined && { notes: dto.notes }),
        ...(dto.sortOrder !== undefined && { sortOrder: dto.sortOrder }),
      });
      const saved = await itemRepository.save(current);

      if (compositionChanged) {
        const sourceId = await this.resolveSource(
          manager,
          variant.id,
          dto.nutritionSourceId ?? existingSourceId,
        );
        const values = await this.getNutrientValues(
          manager,
          variant.id,
          sourceId,
        );
        const calculated = this.calculator.calculate(
          resolved.quantityGrams,
          values,
        );
        await this.saveSnapshots(manager, saved.id, calculated);
      }

      return this.loadItem(manager, saved.id);
    });
  }

  async removeItem(id: number, userId: number): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const item = await manager
        .getRepository(DietMealItems)
        .findOne({ where: { id } });
      if (!item) {
        throw new NotFoundException('Alimento de la comida no encontrado.');
      }
      const meal = await this.requireEditableMeal(
        manager,
        undefined,
        item.dietMealId,
      );
      await this.requireDietPermission(manager, meal.dietId, userId, 'editor');
      await manager.getRepository(DietMealItems).delete(id);
    });
  }

  async nutritionSummary(
    dietId: number,
    userId: number,
  ): Promise<Record<string, unknown>> {
    const manager = this.dataSource.manager;
    await this.requireDietPermission(manager, dietId, userId, 'reader');

    const rows = await manager
      .getRepository(DietItemNutrientSnapshots)
      .query<SummaryRow[]>(
        `SELECT
          meal.id AS dietMealId,
          meal.name AS mealName,
          nutrient.id AS nutrientId,
          nutrient.code AS nutrientCode,
          nutrient.name AS nutrientName,
          nutrient.unit AS nutrientUnit,
          SUM(snapshot.amount) AS amount
        FROM diet_item_nutrient_snapshots snapshot
        INNER JOIN diet_meal_items item ON item.id = snapshot.diet_meal_item_id
        INNER JOIN diet_meals meal ON meal.id = item.diet_meal_id
        INNER JOIN nutrients nutrient ON nutrient.id = snapshot.nutrient_id
        WHERE meal.diet_id = ?
        GROUP BY meal.id, meal.name, nutrient.id, nutrient.code, nutrient.name, nutrient.unit
        ORDER BY meal.display_order ASC, meal.id ASC, nutrient.code ASC`,
        [dietId],
      );

    const totals = new Map<string, Record<string, unknown>>();
    const meals = new Map<
      number,
      {
        mealId: number;
        name: string;
        nutrients: Map<string, Record<string, unknown>>;
      }
    >();
    const dietMeals = await manager.getRepository(DietMeals).find({
      where: { dietId },
      order: { displayOrder: 'ASC', id: 'ASC' },
      select: { id: true, name: true },
    });
    for (const meal of dietMeals) {
      meals.set(meal.id, {
        mealId: meal.id,
        name: meal.name,
        nutrients: new Map(),
      });
    }

    for (const row of rows) {
      const amount = Number(row.amount);
      const nutrient = {
        nutrientId: row.nutrientId,
        code: row.nutrientCode,
        name: row.nutrientName,
        unit: row.nutrientUnit,
        amount,
      };
      const total = totals.get(row.nutrientCode);
      totals.set(
        row.nutrientCode,
        total ? { ...total, amount: Number(total.amount) + amount } : nutrient,
      );

      let meal = meals.get(row.dietMealId);
      if (!meal) {
        meal = {
          mealId: row.dietMealId,
          name: row.mealName,
          nutrients: new Map(),
        };
        meals.set(row.dietMealId, meal);
      }
      const mealNutrient = meal.nutrients.get(row.nutrientCode);
      meal.nutrients.set(
        row.nutrientCode,
        mealNutrient
          ? { ...mealNutrient, amount: Number(mealNutrient.amount) + amount }
          : nutrient,
      );
    }

    const target = await manager
      .getRepository(DietNutritionTargets)
      .findOne({ where: { dietId } });

    return {
      dietId,
      totals: [...totals.values()],
      meals: [...meals.values()].map((meal) => ({
        mealId: meal.mealId,
        name: meal.name,
        nutrients: [...meal.nutrients.values()],
      })),
      target,
    };
  }

  async upsertTargets(
    dietId: number,
    userId: number,
    dto: UpsertDietNutritionTargetDto,
  ): Promise<DietNutritionTargets> {
    return this.dataSource.transaction(async (manager) => {
      await this.requireDietPermission(manager, dietId, userId, 'editor');
      const percentageTotal =
        dto.proteinPercentage + dto.carbohydratePercentage + dto.fatPercentage;
      if (Math.round(percentageTotal * 100) !== 10000) {
        throw new BadRequestException(
          'Los porcentajes de macronutrientes deben sumar 100.',
        );
      }

      const repository = manager.getRepository(DietNutritionTargets);
      const current = await repository.findOne({ where: { dietId } });
      const target = repository.create({
        ...(current ? { id: current.id } : {}),
        dietId,
        requirementCalculationId: current?.requirementCalculationId ?? null,
        energyKcal: String(dto.energyKcal),
        proteinPercentage: String(dto.proteinPercentage),
        carbohydratePercentage: String(dto.carbohydratePercentage),
        fatPercentage: String(dto.fatPercentage),
        proteinGramsTarget: String(dto.proteinGramsTarget),
        carbohydrateGramsTarget: String(dto.carbohydrateGramsTarget),
        fatGramsTarget: String(dto.fatGramsTarget),
        calculationMethod: dto.calculationMethod,
      });
      return repository.save(target);
    });
  }

  private async requireEditableMeal(
    manager: EntityManager,
    dietId: number | undefined,
    mealId: number,
  ): Promise<DietMeals> {
    const meal = await manager.getRepository(DietMeals).findOne({
      where: { id: mealId, ...(dietId !== undefined ? { dietId } : {}) },
      relations: { diet: true },
    });
    if (!meal || meal.diet.deletedAt !== null) {
      throw new NotFoundException('Comida no encontrada.');
    }
    if (meal.diet.status !== 'active') {
      throw new BadRequestException(
        'No se puede modificar una dieta que no está activa.',
      );
    }
    return meal;
  }

  private async requireDiet(
    manager: EntityManager,
    dietId: number,
    editable = false,
  ): Promise<Diets> {
    const diet = await manager.getRepository(Diets).findOne({
      where: { id: dietId, deletedAt: IsNull() },
    });
    if (!diet) {
      throw new NotFoundException('Plan alimenticio no encontrado.');
    }
    if (editable && diet.status !== 'active') {
      throw new BadRequestException(
        'No se puede modificar una dieta que no está activa.',
      );
    }
    return diet;
  }

  private async requireDietPermission(
    manager: EntityManager,
    dietId: number,
    userId: number,
    permission: PatientPermission,
  ): Promise<Diets> {
    const diet = await this.requireDiet(
      manager,
      dietId,
      permission !== 'reader',
    );
    if (diet.patientId === null) {
      throw new ForbiddenException(
        'La planeación nutricional requiere una dieta asociada a un paciente.',
      );
    }
    await this.patientAccessService.requirePatientPermission(
      diet.patientId,
      userId,
      permission,
      manager,
    );
    return diet;
  }

  private async requireActiveVariant(
    manager: EntityManager,
    variantId: number,
  ): Promise<FoodVariants> {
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
    return variant;
  }

  private async resolveQuantity(
    manager: EntityManager,
    dto: Pick<
      PlanDietMealItemDto,
      'foodVariantId' | 'quantity' | 'unit' | 'foodPortionId' | 'exchangeItemId'
    >,
    variantId: number,
  ): Promise<ResolvedQuantity> {
    if (!Number.isFinite(dto.quantity) || dto.quantity <= 0) {
      throw new BadRequestException('La cantidad debe ser positiva.');
    }

    let grams: number;
    let foodPortionId: number | null = null;
    let exchangeItemId: number | null = null;

    if (dto.unit === 'g') {
      if (dto.foodPortionId != null || dto.exchangeItemId != null) {
        throw new BadRequestException(
          'La cantidad en gramos no admite porción ni equivalente.',
        );
      }
      grams = dto.quantity;
    } else if (dto.unit === 'portion') {
      if (dto.foodPortionId == null || dto.exchangeItemId != null) {
        throw new BadRequestException(
          'Selecciona una porción válida para esta cantidad.',
        );
      }
      const portion = await manager.getRepository(FoodPortions).findOne({
        where: { id: dto.foodPortionId, foodVariantId: variantId },
      });
      if (!portion) {
        throw new BadRequestException(
          'La porción no pertenece a la variante seleccionada.',
        );
      }
      foodPortionId = portion.id;
      grams = dto.quantity * Number(portion.gramsEquivalent);
    } else {
      if (dto.exchangeItemId == null || dto.foodPortionId != null) {
        throw new BadRequestException(
          'Selecciona un elemento de intercambio válido.',
        );
      }
      const exchangeItem = await manager
        .getRepository(FoodExchangeItems)
        .findOne({
          where: { id: dto.exchangeItemId, foodVariantId: variantId },
        });
      if (!exchangeItem) {
        throw new BadRequestException(
          'El equivalente no pertenece a la variante seleccionada.',
        );
      }
      const exchange = await manager
        .getRepository(FoodExchanges)
        .findOne({ where: { id: exchangeItem.foodExchangeId } });
      const system = exchange
        ? await manager.getRepository(ExchangeSystems).findOne({
            where: { id: exchange.exchangeSystemId, status: 'published' },
          })
        : null;
      if (!system) {
        throw new BadRequestException(
          'Solo se pueden usar equivalentes de ediciones publicadas.',
        );
      }
      exchangeItemId = exchangeItem.id;
      grams = dto.quantity * Number(exchangeItem.quantityG);
    }

    const quantityGrams = this.roundTo(grams, 3);
    const quantity = this.roundTo(dto.quantity, 3);
    if (
      !Number.isFinite(quantityGrams) ||
      quantityGrams <= 0 ||
      quantity <= 0 ||
      quantityGrams > 999999999.999
    ) {
      throw new BadRequestException(
        'La cantidad normalizada está fuera del rango permitido.',
      );
    }

    return {
      quantity,
      unit: dto.unit,
      quantityGrams,
      foodPortionId,
      exchangeItemId,
    };
  }

  private async resolveSource(
    manager: EntityManager,
    variantId: number,
    requestedSourceId?: number,
  ): Promise<number> {
    const values = await manager.getRepository(FoodNutrientValues).find({
      where: {
        foodVariantId: variantId,
        ...(requestedSourceId !== undefined
          ? { sourceId: requestedSourceId }
          : {}),
      },
      select: { sourceId: true },
    });
    const sourceIds = [...new Set(values.map((value) => value.sourceId))];

    if (sourceIds.length === 0) {
      throw new BadRequestException(
        'La variante no tiene composición nutricional en la fuente seleccionada.',
      );
    }
    if (sourceIds.length > 1) {
      throw new BadRequestException(
        'La variante tiene varias fuentes nutricionales; especifica nutritionSourceId.',
      );
    }
    return sourceIds[0];
  }

  private requireSingleSource(sourceIds: number[]): number {
    const uniqueIds = [...new Set(sourceIds)];
    if (uniqueIds.length !== 1) {
      throw new BadRequestException(
        'El snapshot de la línea no tiene una única fuente nutricional.',
      );
    }
    return uniqueIds[0];
  }

  private getNutrientValues(
    manager: EntityManager,
    variantId: number,
    sourceId: number,
  ): Promise<FoodNutrientValues[]> {
    return manager.getRepository(FoodNutrientValues).find({
      where: { foodVariantId: variantId, sourceId },
    });
  }

  private async saveSnapshots(
    manager: EntityManager,
    itemId: number,
    nutrients: { nutrientId: number; sourceId: number; amount: number }[],
  ): Promise<void> {
    if (nutrients.length === 0) {
      throw new BadRequestException(
        'No hay nutrientes registrados para calcular esta línea.',
      );
    }

    const repository = manager.getRepository(DietItemNutrientSnapshots);
    await repository.delete({ dietMealItemId: itemId });
    await repository.save(
      nutrients.map((nutrient) =>
        repository.create({
          dietMealItemId: itemId,
          nutrientId: nutrient.nutrientId,
          sourceId: nutrient.sourceId,
          amount: String(nutrient.amount),
        }),
      ),
    );
  }

  private async loadItem(
    manager: EntityManager,
    itemId: number,
  ): Promise<Record<string, unknown>> {
    const item = await manager.getRepository(DietMealItems).findOne({
      where: { id: itemId },
    });
    if (!item) {
      throw new NotFoundException('Alimento de la comida no encontrado.');
    }
    const snapshots = await manager
      .getRepository(DietItemNutrientSnapshots)
      .query<Record<string, unknown>[]>(
        `SELECT
          snapshot.nutrient_id AS nutrientId,
          nutrient.code AS code,
          nutrient.name AS name,
          nutrient.unit AS unit,
          snapshot.amount AS amount,
          snapshot.source_id AS sourceId
        FROM diet_item_nutrient_snapshots snapshot
        INNER JOIN nutrients nutrient ON nutrient.id = snapshot.nutrient_id
        WHERE snapshot.diet_meal_item_id = ?
        ORDER BY nutrient.code ASC`,
        [itemId],
      );

    return { ...item, nutrients: snapshots };
  }

  private roundTo(value: number, precision: number): number {
    return Number(value.toFixed(precision));
  }
}
