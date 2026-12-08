import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, EntityManager, In, IsNull } from 'typeorm';
import {
  UpdateDietMealItemDto,
  PlanDietMealItemDto,
  UpsertDietNutritionTargetDto,
} from '../dto/plan-diet-meal-item.dto';
import { ReplaceDietMealsDto } from '../dto/replace-diet-meals.dto';
import {
  DietItemNutrientSnapshots,
  DietMealItems,
  DietNutritionTargets,
} from '../entities/diet-planning.entity';
import { DietMeals } from '../entities/diet-meal.entity';
import { Diets } from '../entities/diet.entity';
import { DietChangeAudit } from '../entities/diet-change-audit.entity';
import {
  ExchangeSystems,
  FoodExchangeItems,
  FoodExchanges,
  FoodGroupAssignments,
  FoodNutrientValues,
  FoodPortions,
  FoodVariants,
  Foods,
  Nutrients,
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

interface PreparedNutrient {
  nutrientId: number;
  sourceId: number;
  amount: number;
  code: string;
  name: string;
  unit: string;
}

interface PreparedItem {
  variant: FoodVariants;
  resolved: ResolvedQuantity;
  sourceId: number;
  nutrients: PreparedNutrient[];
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
      const saved = await this.saveItem(manager, mealId, dto);
      await this.recordDietChange(
        manager,
        dietId,
        userId,
        'food_added',
        {},
        { mealId, item: dto },
      );
      return saved;
    });
  }

  async getEditorData(
    dietId: number,
    userId: number,
  ): Promise<Record<string, unknown>> {
    const manager = this.dataSource.manager;
    const diet = await this.requireDietPermission(
      manager,
      dietId,
      userId,
      'reader',
    );
    const mealRows = await manager.getRepository(DietMeals).find({
      where: { dietId },
      order: { displayOrder: 'ASC', id: 'ASC' },
    });
    const meals: Record<string, unknown>[] = [];

    for (const meal of mealRows) {
      const itemRows = await manager.getRepository(DietMealItems).find({
        where: { dietMealId: meal.id },
        order: { sortOrder: 'ASC', id: 'ASC' },
      });
      const items: Record<string, unknown>[] = [];
      const nutrientTotals = new Map<
        string,
        {
          nutrientId: number;
          code: string;
          name: string;
          unit: string;
          amount: number;
        }
      >();

      for (const item of itemRows) {
        const detail = await this.loadItem(manager, item.id);
        items.push(detail);
        const nutrients = detail.nutrients as {
          nutrientId: number;
          code: string;
          name: string;
          unit: string;
          amount: string | number;
        }[];
        for (const nutrient of nutrients) {
          const existing = nutrientTotals.get(nutrient.code);
          nutrientTotals.set(nutrient.code, {
            nutrientId: nutrient.nutrientId,
            code: nutrient.code,
            name: nutrient.name,
            unit: nutrient.unit,
            amount: (existing?.amount ?? 0) + Number(nutrient.amount),
          });
        }
      }

      meals.push({
        ...meal,
        items,
        nutritionSummary: [...nutrientTotals.values()],
      });
    }

    return {
      ...diet,
      meals,
      nutritionSummary: await this.nutritionSummary(dietId, userId),
    };
  }

  async replaceMeals(
    dietId: number,
    userId: number,
    dto: ReplaceDietMealsDto,
  ): Promise<Record<string, unknown>> {
    await this.dataSource.transaction(async (manager) => {
      await this.requireDietPermission(manager, dietId, userId, 'editor');
      const repository = manager.getRepository(DietMeals);
      const currentMeals = await repository.find({ where: { dietId } });
      const previousMeals = currentMeals.map((meal) => ({
        id: meal.id,
        name: meal.name,
        mealTime: meal.mealTime,
        foods: meal.foods,
        calories: meal.calories,
      }));
      const requestedIds = dto.meals.flatMap((meal) =>
        meal.id === undefined ? [] : [meal.id],
      );
      if (new Set(requestedIds).size !== requestedIds.length) {
        throw new BadRequestException(
          'No se puede repetir una comida en la solicitud.',
        );
      }
      const ownedIds = new Set(currentMeals.map((meal) => meal.id));
      if (requestedIds.some((id) => !ownedIds.has(id))) {
        throw new BadRequestException(
          'Todas las comidas existentes deben pertenecer a esta dieta.',
        );
      }

      for (const meal of currentMeals) {
        if (!requestedIds.includes(meal.id)) {
          await repository.remove(meal);
        }
      }

      for (const [index, input] of dto.meals.entries()) {
        const meal = repository.create({
          ...(input.id !== undefined ? { id: input.id } : {}),
          dietId,
          name: input.name.trim(),
          mealTime: input.mealTime,
          displayOrder: input.displayOrder ?? index,
          foods:
            input.legacyFoods ??
            JSON.stringify(
              input.items.map((item) => ({
                foodVariantId: item.foodVariantId,
                quantity: item.quantity,
                unit: item.unit,
              })),
            ),
          calories: 0,
          notes: input.notes ?? null,
        });
        const savedMeal = await repository.save(meal);
        await manager
          .getRepository(DietMealItems)
          .delete({ dietMealId: savedMeal.id });
        let mealEnergy = 0;
        const foodDescriptions: string[] = [];
        for (const item of input.items) {
          const savedItem = await this.saveItem(manager, savedMeal.id, item);
          const itemNutrients = savedItem.nutrients as Record<
            string,
            unknown
          >[];
          mealEnergy += this.findCanonicalNutrients(itemNutrients).energy ?? 0;
          if (
            typeof savedItem.foodName === 'string' &&
            typeof savedItem.quantity === 'string' &&
            typeof savedItem.unit === 'string'
          ) {
            foodDescriptions.push(
              `${savedItem.foodName} · ${savedItem.quantity} ${savedItem.unit}`,
            );
          }
        }
        savedMeal.calories = Math.round(mealEnergy);
        if (input.legacyFoods === undefined) {
          savedMeal.foods = foodDescriptions.join('\n');
        }
        await repository.save(savedMeal);
      }
      await this.recordDietChange(
        manager,
        dietId,
        userId,
        'meals_replaced',
        { meals: previousMeals },
        { meals: dto.meals },
      );
    });

    return this.getEditorData(dietId, userId);
  }

  async previewMeals(
    dietId: number,
    userId: number,
    dto: ReplaceDietMealsDto,
  ): Promise<Record<string, unknown>> {
    const manager = this.dataSource.manager;
    const diet = await this.requireDietPermission(
      manager,
      dietId,
      userId,
      'editor',
    );
    const meals: {
      id: number | null;
      name: string;
      mealTime: string;
      scheduledTime: string;
      displayOrder: number;
      items: Record<string, unknown>[];
      nutritionSummary: {
        nutrientId: number;
        code: string;
        name: string;
        unit: string;
        amount: number;
      }[];
    }[] = [];
    const dietNutrients = new Map<
      string,
      {
        nutrientId: number;
        code: string;
        name: string;
        unit: string;
        amount: number;
      }
    >();

    for (const [index, meal] of dto.meals.entries()) {
      const mealNutrients = new Map<
        string,
        {
          nutrientId: number;
          code: string;
          name: string;
          unit: string;
          amount: number;
        }
      >();
      const items: Record<string, unknown>[] = [];
      for (const item of meal.items) {
        const calculated = await this.calculateItem(manager, item);
        const detail = await this.describePreviewItem(
          manager,
          item,
          calculated,
        );
        items.push(detail);
        this.accumulateNutrients(mealNutrients, calculated.nutrients);
        this.accumulateNutrients(dietNutrients, calculated.nutrients);
      }
      meals.push({
        id: meal.id ?? null,
        name: meal.name,
        mealTime: meal.mealTime,
        scheduledTime: meal.mealTime,
        displayOrder: meal.displayOrder ?? index,
        items,
        nutritionSummary: [...mealNutrients.values()],
      });
    }

    const nutritionSummary = await this.nutritionSummaryForAmounts(
      manager,
      dietId,
      userId,
      [...dietNutrients.values()],
    );
    const errors = [
      ...(meals.length === 0
        ? ['Agrega al menos una comida para guardar el plan.']
        : []),
      ...meals
        .filter((meal) => meal.items.length === 0)
        .map((meal) => `La comida "${meal.name}" debe incluir un alimento.`),
      ...(diet.calories <= 0 &&
      Number(nutritionSummary.target?.energyKcal ?? 0) <= 0
        ? ['Define un objetivo de calorías antes de guardar el plan.']
        : []),
    ];
    const validation = {
      isValid: errors.length === 0,
      errors,
      warnings: nutritionSummary.warnings,
    };

    return {
      dietId,
      meals,
      totals: [...dietNutrients.values()],
      nutritionSummary,
      validation,
    };
  }

  async publish(
    dietId: number,
    userId: number,
  ): Promise<Record<string, unknown>> {
    await this.dataSource.transaction(async (manager) => {
      const diet = await this.requireDietPermission(
        manager,
        dietId,
        userId,
        'editor',
      );
      if (diet.status !== 'draft') {
        throw new BadRequestException(
          'Solo se pueden guardar como plan las dietas en borrador.',
        );
      }
      if (diet.patientId === null) {
        throw new BadRequestException(
          'Asigna un paciente antes de guardar el plan.',
        );
      }
      const target = await manager
        .getRepository(DietNutritionTargets)
        .findOne({ where: { dietId } });
      const energyTarget =
        target?.energyKcal != null ? Number(target.energyKcal) : diet.calories;
      if (energyTarget <= 0) {
        throw new BadRequestException(
          'Define un objetivo de calorías antes de guardar el plan.',
        );
      }

      const meals = await manager.getRepository(DietMeals).find({
        where: { dietId },
        order: { displayOrder: 'ASC', id: 'ASC' },
      });
      if (meals.length === 0 || meals.length > 6) {
        throw new BadRequestException(
          'El plan debe contener entre una y seis comidas.',
        );
      }
      for (const meal of meals) {
        const itemCount = await manager
          .getRepository(DietMealItems)
          .count({ where: { dietMealId: meal.id } });
        if (itemCount === 0) {
          throw new BadRequestException(
            `La comida "${meal.name}" debe incluir al menos un alimento.`,
          );
        }
      }
      const settings = await manager.query<
        { diet_edit_window_days: number | string }[]
      >(
        `SELECT diet_edit_window_days
         FROM nutritionist_settings WHERE nutritionist_id = ?`,
        [userId],
      );
      const editWindowDays = Number(settings[0]?.diet_edit_window_days ?? 7);
      const publishedAt = new Date();
      const editableUntil = new Date(
        publishedAt.getTime() + editWindowDays * 24 * 60 * 60 * 1000,
      );
      await manager.getRepository(Diets).update(dietId, {
        status: 'active',
        publishedAt,
        editableUntil,
      });
      await this.recordDietChange(
        manager,
        dietId,
        userId,
        'published',
        { status: 'draft' },
        { status: 'active', publishedAt, editableUntil },
      );
    });

    return this.getEditorData(dietId, userId);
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
        const previous = { notes: current.notes, sortOrder: current.sortOrder };
        if (dto.notes !== undefined) current.notes = dto.notes;
        if (dto.sortOrder !== undefined) current.sortOrder = dto.sortOrder;
        await itemRepository.save(current);
        await this.recordDietChange(
          manager,
          meal.dietId,
          userId,
          'food_updated',
          previous,
          { notes: current.notes, sortOrder: current.sortOrder },
        );
        return this.loadItem(manager, current.id);
      }

      const previous = {
        foodVariantId: current.foodVariantId,
        quantity: current.quantity,
        unit: current.unit,
        foodPortionId: current.foodPortionId,
      };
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
      await this.recordDietChange(
        manager,
        meal.dietId,
        userId,
        'food_updated',
        previous,
        { ...dto },
      );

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
      const previous = { ...item };
      await manager.getRepository(DietMealItems).delete(id);
      await this.recordDietChange(
        manager,
        meal.dietId,
        userId,
        'food_removed',
        previous,
        {},
      );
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
    const emptyMeals: string[] = [];
    for (const meal of dietMeals) {
      const itemCount = await manager
        .getRepository(DietMealItems)
        .count({ where: { dietMealId: meal.id } });
      if (itemCount === 0) emptyMeals.push(meal.name);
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

    const nutritionProgress = await this.nutritionSummaryForAmounts(
      manager,
      dietId,
      userId,
      [...totals.values()],
    );

    return {
      dietId,
      totals: [...totals.values()],
      meals: [...meals.values()].map((meal) => ({
        mealId: meal.mealId,
        name: meal.name,
        nutrients: [...meal.nutrients.values()],
      })),
      ...nutritionProgress,
      validation: {
        isValid: dietMeals.length > 0 && emptyMeals.length === 0,
        errors: [
          ...(dietMeals.length === 0
            ? ['Agrega al menos una comida para guardar el plan.']
            : []),
          ...emptyMeals.map(
            (name) => `La comida "${name}" no tiene alimentos.`,
          ),
        ],
        warnings: nutritionProgress.warnings,
      },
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
      const saved = await repository.save(target);
      await this.recordDietChange(
        manager,
        dietId,
        userId,
        'nutrition_targets_updated',
        current ? { ...current } : {},
        { ...saved },
      );
      return saved;
    });
  }

  private async saveItem(
    manager: EntityManager,
    mealId: number,
    dto: PlanDietMealItemDto,
  ): Promise<Record<string, unknown>> {
    const prepared = await this.calculateItem(manager, dto);
    const itemRepository = manager.getRepository(DietMealItems);
    const item = await itemRepository.save(
      itemRepository.create({
        dietMealId: mealId,
        foodVariantId: prepared.variant.id,
        foodPortionId: prepared.resolved.foodPortionId,
        quantity: String(prepared.resolved.quantity),
        unit: prepared.resolved.unit,
        quantityGrams: String(prepared.resolved.quantityGrams),
        exchangeItemId: prepared.resolved.exchangeItemId,
        notes: dto.notes ?? null,
        sortOrder: dto.sortOrder ?? 0,
      }),
    );
    await this.saveSnapshots(manager, item.id, prepared.nutrients);
    return this.loadItem(manager, item.id);
  }

  private async calculateItem(
    manager: EntityManager,
    dto: PlanDietMealItemDto,
  ): Promise<PreparedItem> {
    const variant = await this.requireActiveVariant(manager, dto.foodVariantId);
    const resolved = await this.resolveQuantity(manager, dto, variant.id);
    const sourceId = await this.resolveSource(
      manager,
      variant.id,
      dto.nutritionSourceId,
    );
    const values = await this.getNutrientValues(manager, variant.id, sourceId);
    const amounts = this.calculator.calculate(resolved.quantityGrams, values);
    const nutrients = await manager.getRepository(Nutrients).find({
      where: { id: In(amounts.map((value) => value.nutrientId)) },
      order: { code: 'ASC' },
    });
    const nutrientById = new Map(
      nutrients.map((nutrient) => [nutrient.id, nutrient]),
    );
    return {
      variant,
      resolved,
      sourceId,
      nutrients: amounts.map((amount) => {
        const nutrient = nutrientById.get(amount.nutrientId);
        if (!nutrient) {
          throw new NotFoundException(
            `No se encontró el nutriente ${amount.nutrientId}.`,
          );
        }
        return {
          ...amount,
          code: nutrient.code,
          name: nutrient.name,
          unit: nutrient.unit,
        };
      }),
    };
  }

  private async describePreviewItem(
    manager: EntityManager,
    dto: PlanDietMealItemDto,
    prepared: PreparedItem,
  ): Promise<Record<string, unknown>> {
    return this.describeItem(
      manager,
      {
        id: null,
        dietMealId: null,
        foodVariantId: prepared.variant.id,
        quantity: String(prepared.resolved.quantity),
        unit: prepared.resolved.unit,
        quantityGrams: String(prepared.resolved.quantityGrams),
        foodPortionId: prepared.resolved.foodPortionId,
        exchangeItemId: prepared.resolved.exchangeItemId,
        notes: dto.notes ?? null,
        sortOrder: dto.sortOrder ?? 0,
      },
      prepared,
    );
  }

  private async describeItem(
    manager: EntityManager,
    item: {
      id: number | null;
      dietMealId: number | null;
      foodVariantId: number;
      quantity: string;
      unit: string;
      quantityGrams: string;
      foodPortionId: number | null;
      exchangeItemId: number | null;
      notes: string | null;
      sortOrder: number;
    },
    prepared?: PreparedItem,
  ): Promise<Record<string, unknown>> {
    const variant =
      prepared?.variant ??
      (await manager.getRepository(FoodVariants).findOne({
        where: { id: item.foodVariantId },
      }));
    if (!variant) {
      throw new NotFoundException('Variante de alimento no encontrada.');
    }
    const food = await manager.getRepository(Foods).findOne({
      where: { id: variant.foodId },
    });
    if (!food) {
      throw new NotFoundException('Alimento no encontrado.');
    }
    const groupRows = await manager.getRepository(FoodGroupAssignments).query<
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
      [food.id],
    );
    const nutrientRows =
      prepared?.nutrients ??
      (await manager
        .getRepository(DietItemNutrientSnapshots)
        .query<
          {
            nutrientId: number;
            sourceId: number;
            amount: string | number;
            code: string;
            name: string;
            unit: string;
          }[]
        >(
          `SELECT snapshot.nutrient_id AS nutrientId, snapshot.source_id AS sourceId,
            snapshot.amount AS amount, nutrient.code AS code,
            nutrient.name AS name, nutrient.unit AS unit
          FROM diet_item_nutrient_snapshots snapshot
          INNER JOIN nutrients nutrient ON nutrient.id = snapshot.nutrient_id
          WHERE snapshot.diet_meal_item_id = ?
          ORDER BY nutrient.code ASC`,
          [item.id],
        )
        .then((rows) =>
          rows.map((row) => ({ ...row, amount: Number(row.amount) })),
        ));
    let equivalents: Record<string, unknown>[] = [];
    if (item.exchangeItemId !== null) {
      equivalents = await manager
        .getRepository(FoodExchangeItems)
        .query<Record<string, unknown>[]>(
          `SELECT exchange_item.id AS exchangeItemId,
            exchange_item.quantity_g AS quantityGrams,
            exchange.id AS exchangeId, exchange.name AS groupName,
            system.id AS exchangeSystemId, system.name AS exchangeSystemName,
            system.version AS exchangeSystemVersion,
            food_group.id AS foodGroupId, food_group.name AS foodGroupName
          FROM food_exchange_items exchange_item
          INNER JOIN food_exchanges exchange ON exchange.id = exchange_item.food_exchange_id
          INNER JOIN exchange_systems system ON system.id = exchange.exchange_system_id
          INNER JOIN food_groups food_group ON food_group.id = exchange.food_group_id
          WHERE exchange_item.id = ?`,
          [item.exchangeItemId],
        );
    }

    return {
      ...item,
      foodId: food.id,
      foodCode: food.code,
      foodName: food.name,
      foodDescription: food.description,
      foodVariantName: variant.name,
      preparation: variant.preparation,
      edibleState: variant.edibleState,
      foodGroups: groupRows,
      equivalents,
      nutrients: nutrientRows,
    };
  }

  private accumulateNutrients(
    totals: Map<
      string,
      {
        nutrientId: number;
        code: string;
        name: string;
        unit: string;
        amount: number;
      }
    >,
    nutrients: PreparedNutrient[],
  ): void {
    for (const nutrient of nutrients) {
      const current = totals.get(nutrient.code);
      totals.set(nutrient.code, {
        nutrientId: nutrient.nutrientId,
        code: nutrient.code,
        name: nutrient.name,
        unit: nutrient.unit,
        amount: (current?.amount ?? 0) + nutrient.amount,
      });
    }
  }

  private async nutritionSummaryForAmounts(
    manager: EntityManager,
    dietId: number,
    userId: number,
    totals: Record<string, unknown>[],
  ): Promise<{
    target: DietNutritionTargets | null;
    progress: Record<string, unknown>;
    warnings: string[];
  }> {
    const diet = await this.requireDietPermission(
      manager,
      dietId,
      userId,
      'reader',
    );
    const target = await manager
      .getRepository(DietNutritionTargets)
      .findOne({ where: { dietId } });
    const patient = diet.patientId
      ? await manager
          .query<
            {
              weight: number | string | null;
              proteinPercentage: number | string | null;
              carbohydratePercentage: number | string | null;
              fatPercentage: number | string | null;
              waterMlPerKg: number | string | null;
              fiberGramsPer1000Kcal: number | string | null;
            }[]
          >(
            `SELECT patient.weight AS weight,
            config.protein_percentage AS proteinPercentage,
            config.carbohydrate_percentage AS carbohydratePercentage,
            config.fat_percentage AS fatPercentage,
            config.water_ml_per_kg AS waterMlPerKg,
            config.fiber_g_per_1000_kcal AS fiberGramsPer1000Kcal
          FROM patients patient
          LEFT JOIN patient_nutrition_config config ON config.patient_id = patient.id
          WHERE patient.id = ?`,
            [diet.patientId],
          )
          .then((rows) => rows[0])
      : undefined;
    const actual = this.findCanonicalNutrients(totals);
    const energyTarget =
      target?.energyKcal != null ? Number(target.energyKcal) : diet.calories;
    const macroTargets = {
      protein:
        target?.proteinGramsTarget != null
          ? Number(target.proteinGramsTarget)
          : this.deriveMacroTarget(
              energyTarget,
              Number(patient?.proteinPercentage ?? 0),
              4,
            ),
      carbohydrates:
        target?.carbohydrateGramsTarget != null
          ? Number(target.carbohydrateGramsTarget)
          : this.deriveMacroTarget(
              energyTarget,
              Number(patient?.carbohydratePercentage ?? 0),
              4,
            ),
      fats:
        target?.fatGramsTarget != null
          ? Number(target.fatGramsTarget)
          : this.deriveMacroTarget(
              energyTarget,
              Number(patient?.fatPercentage ?? 0),
              9,
            ),
    };
    const weight = patient?.weight == null ? null : Number(patient.weight);
    const waterTarget =
      weight === null || patient?.waterMlPerKg == null
        ? null
        : weight * Number(patient.waterMlPerKg);
    const fiberTarget =
      patient?.fiberGramsPer1000Kcal == null
        ? null
        : (energyTarget / 1000) * Number(patient.fiberGramsPer1000Kcal);
    const progress = {
      energy: this.nutrientProgress(energyTarget, actual.energy, 'kcal'),
      macronutrients: {
        protein: {
          ...this.nutrientProgress(macroTargets.protein, actual.protein, 'g'),
          energyKcal: actual.protein === null ? null : actual.protein * 4,
          energyPercentage:
            actual.protein === null || energyTarget <= 0
              ? null
              : Number(((actual.protein * 4 * 100) / energyTarget).toFixed(2)),
        },
        carbohydrates: {
          ...this.nutrientProgress(
            macroTargets.carbohydrates,
            actual.carbohydrates,
            'g',
          ),
          energyKcal:
            actual.carbohydrates === null ? null : actual.carbohydrates * 4,
          energyPercentage:
            actual.carbohydrates === null || energyTarget <= 0
              ? null
              : Number(
                  ((actual.carbohydrates * 4 * 100) / energyTarget).toFixed(2),
                ),
        },
        fats: {
          ...this.nutrientProgress(macroTargets.fats, actual.fats, 'g'),
          energyKcal: actual.fats === null ? null : actual.fats * 9,
          energyPercentage:
            actual.fats === null || energyTarget <= 0
              ? null
              : Number(((actual.fats * 9 * 100) / energyTarget).toFixed(2)),
        },
      },
      otherNutrients: {
        waterMl: this.nutrientProgress(waterTarget, actual.water, 'ml'),
        fiberGrams: this.nutrientProgress(fiberTarget, actual.fiber, 'g'),
        sugarsGrams: this.nutrientProgress(null, actual.sugars, 'g'),
      },
    };
    const energyProgress = progress.energy as {
      target: number;
      actual: number | null;
      remaining: number | null;
      percentage: number | null;
      progressPercentage: number | null;
      unit: string;
    };
    const warnings: string[] = [];
    const energyPercentage = energyProgress.progressPercentage;
    if (energyProgress.actual === null) {
      warnings.push(
        'No hay un valor de energía disponible en la fuente nutricional.',
      );
    }
    if (energyPercentage !== null && energyPercentage > 100) {
      warnings.push('La dieta supera el objetivo de energía.');
    }
    for (const [name, value] of Object.entries(
      progress.macronutrients as Record<
        string,
        { progressPercentage: number | null }
      >,
    )) {
      if (value.progressPercentage !== null && value.progressPercentage > 100) {
        warnings.push(`El objetivo de ${name} está superado.`);
      }
    }

    return {
      target,
      progress: {
        ...progress,
        energy: {
          targetKcal: energyProgress.target,
          actualKcal: energyProgress.actual,
          remainingKcal: energyProgress.remaining,
          progressPercentage: energyProgress.progressPercentage,
        },
      },
      warnings,
    };
  }

  private findCanonicalNutrients(
    totals: Record<string, unknown>[],
  ): Record<string, number | null> {
    const normalized = new Map(
      totals.map((nutrient) => [
        String(nutrient.code)
          .toLowerCase()
          .replace(/[^a-z0-9]/g, ''),
        {
          amount: Number(nutrient.amount),
          unit: String(nutrient.unit)
            .toLowerCase()
            .replace(/[^a-z0-9]/g, ''),
        },
      ]),
    );
    const find = (expectedUnit: string, ...codes: string[]) => {
      for (const code of codes) {
        const value = normalized.get(code);
        if (value === undefined) continue;
        const unitMatches =
          expectedUnit === 'g'
            ? ['g', 'gram', 'grams', 'gramo', 'gramos'].includes(value.unit)
            : expectedUnit === 'kcal'
              ? ['kcal', 'kilocalorie', 'kilocalories'].includes(value.unit)
              : [
                  'ml',
                  'milliliter',
                  'milliliters',
                  'millilitre',
                  'millilitres',
                ].includes(value.unit);
        if (unitMatches) return value.amount;
      }
      return null;
    };
    return {
      energy: find('kcal', 'energykcal', 'kcal', 'energy'),
      protein: find('g', 'proteing', 'protein'),
      carbohydrates: find(
        'g',
        'carbohydrateg',
        'carbohydrate',
        'carbohydrates',
        'carbs',
      ),
      fats: find('g', 'fatg', 'fat', 'lipid', 'lipids'),
      water: find('ml', 'waterml', 'water'),
      fiber: find('g', 'fiberg', 'fiber', 'fibre'),
      sugars: find('g', 'sugarsg', 'sugar', 'sugars'),
    };
  }

  private nutrientProgress(
    target: number | null,
    actual: number | null,
    unit: string,
  ): {
    target: number | null;
    actual: number | null;
    remaining: number | null;
    percentage: number | null;
    progressPercentage: number | null;
    unit: string;
  } {
    const percentage =
      target === null || actual === null || target <= 0
        ? null
        : Number(((actual / target) * 100).toFixed(2));
    return {
      target,
      actual,
      remaining:
        target === null || actual === null
          ? null
          : Number((target - actual).toFixed(2)),
      percentage,
      progressPercentage: percentage,
      unit,
    };
  }

  private deriveMacroTarget(
    energyKcal: number,
    percentage: number,
    kcalPerGram: number,
  ): number {
    return energyKcal > 0 && percentage > 0
      ? Number(((energyKcal * (percentage / 100)) / kcalPerGram).toFixed(3))
      : 0;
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
    if (meal.diet.status === 'completed') {
      throw new BadRequestException(
        'No se puede modificar una dieta completada.',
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
    if (editable && diet.status === 'completed') {
      throw new BadRequestException(
        'No se puede modificar una dieta completada.',
      );
    }
    if (
      editable &&
      diet.status === 'active' &&
      (!diet.editableUntil || diet.editableUntil.getTime() <= Date.now())
    ) {
      throw new BadRequestException(
        'Venció el plazo de edición de esta dieta publicada.',
      );
    }
    return diet;
  }

  private async recordDietChange(
    manager: EntityManager,
    dietId: number,
    userId: number,
    changeType: string,
    previousValues: Record<string, unknown>,
    newValues: Record<string, unknown>,
  ): Promise<void> {
    await manager.getRepository(DietChangeAudit).save({
      dietId,
      changedByUserId: userId,
      changeType,
      previousValues,
      newValues,
    });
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
      await this.patientAccessService.requireProfessionalUser(userId, manager);
    } else {
      await this.patientAccessService.requirePatientPermission(
        diet.patientId,
        userId,
        permission,
        manager,
      );
    }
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
        where: {
          id: dto.foodPortionId,
          foodVariantId: variantId,
        },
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
    return this.describeItem(manager, {
      id: item.id,
      dietMealId: item.dietMealId,
      foodVariantId: item.foodVariantId,
      quantity: item.quantity,
      unit: item.unit,
      quantityGrams: item.quantityGrams,
      foodPortionId: item.foodPortionId,
      exchangeItemId: item.exchangeItemId,
      notes: item.notes,
      sortOrder: item.sortOrder,
    });
  }

  private roundTo(value: number, precision: number): number {
    return Number(value.toFixed(precision));
  }
}
