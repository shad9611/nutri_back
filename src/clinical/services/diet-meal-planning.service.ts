import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, EntityManager, In, IsNull } from 'typeorm';
import { CalculatedNutrient } from './diet-nutrition-calculator.service';
import { AuthenticatedUser } from '../../auth/interfaces/authenticated-request';
import { UserRole } from '../../users/user.enums';
import { ReplaceDietMealsDto } from '../dto/replace-diet-meals.dto';
import { Diets } from '../entities/diet.entity';
import { Patients } from '../../patients/patient.entity';
import { DietMeals } from '../entities/diet-meal.entity';
import {
  DietMealItems,
  DietItemNutrientSnapshots,
} from '../entities/diet-planning.entity';
import {
  ExchangeSystems,
  FoodExchangeItems,
  FoodExchanges,
  FoodNutrientValues,
  FoodPortions,
  FoodVariants,
  Foods,
  Nutrients,
} from '../entities/nutrition-catalog.entity';
import {
  DietItemCalculationService,
  DietItemCatalogData,
} from './diet-item-calculation.service';

@Injectable()
export class DietMealPlanningService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly calculation: DietItemCalculationService,
  ) {}

  async getEditor(dietId: number, actor: AuthenticatedUser) {
    return this.dataSource.transaction(async (manager) => {
      const diet = await manager.getRepository(Diets).findOne({
        where: { id: dietId, deletedAt: IsNull() },
      });
      if (!diet) throw new NotFoundException('Plan alimenticio no encontrado.');
      await this.assertDietAccess(manager, diet, actor);
      await this.assertDietAccess(manager, diet, actor);
      const meals = await manager.getRepository(DietMeals).find({
        where: { dietId },
        order: { displayOrder: 'ASC', id: 'ASC' },
      });
      const items = meals.length
        ? await manager.getRepository(DietMealItems).find({
            where: { dietMealId: In(meals.map((meal) => meal.id)) },
            order: { sortOrder: 'ASC', id: 'ASC' },
          })
        : [];
      const [snapshots, variants] = await Promise.all([
        items.length
          ? manager.getRepository(DietItemNutrientSnapshots).find({
              where: { dietMealItemId: In(items.map((item) => item.id)) },
            })
          : Promise.resolve([]),
        items.length
          ? manager.getRepository(FoodVariants).find({
              where: {
                id: In([...new Set(items.map((item) => item.foodVariantId))]),
              },
            })
          : Promise.resolve([]),
      ]);
      const foods = variants.length
        ? await manager.getRepository(Foods).find({
            where: {
              id: In([...new Set(variants.map((variant) => variant.foodId))]),
            },
          })
        : [];
      const values = variants.length
        ? await manager.getRepository(FoodNutrientValues).find({
            where: { foodVariantId: In(variants.map((variant) => variant.id)) },
          })
        : [];
      const nutrients = values.length
        ? await manager.getRepository(Nutrients).find({
            where: {
              id: In([...new Set(values.map((value) => value.nutrientId))]),
            },
          })
        : [];
      const nutrientById = new Map(
        nutrients.map((nutrient) => [nutrient.id, nutrient]),
      );
      const compositionByVariant = new Map<
        number,
        {
          sourceId: number;
          nutrientCode: string;
          nutrientUnit: string;
          amount: string;
          basisQuantity: string;
          basisUnit: string;
        }[]
      >();
      for (const value of values) {
        const nutrient = nutrientById.get(value.nutrientId);
        if (!nutrient) continue;
        const group = compositionByVariant.get(value.foodVariantId) ?? [];
        group.push({
          sourceId: value.sourceId,
          nutrientCode: nutrient.code,
          nutrientUnit: nutrient.unit,
          amount: value.amount,
          basisQuantity: value.basisQuantity,
          basisUnit: value.basisUnit,
        });
        compositionByVariant.set(value.foodVariantId, group);
      }
      const variantById = new Map(
        variants.map((variant) => [variant.id, variant]),
      );
      const foodById = new Map(foods.map((food) => [food.id, food]));
      const snapshotsByItem = new Map<number, typeof snapshots>();
      const itemsByMeal = new Map<number, typeof items>();
      for (const snapshot of snapshots) {
        const group = snapshotsByItem.get(snapshot.dietMealItemId) ?? [];
        group.push(snapshot);
        snapshotsByItem.set(snapshot.dietMealItemId, group);
      }
      for (const item of items) {
        const group = itemsByMeal.get(item.dietMealId) ?? [];
        group.push(item);
        itemsByMeal.set(item.dietMealId, group);
      }
      return {
        ...diet,
        meals: meals.map((meal) => ({
          ...meal,
          legacyFoods:
            meal.legacyFoods ??
            (itemsByMeal.has(meal.id) ? null : meal.foods || null),
          items: (itemsByMeal.get(meal.id) ?? []).map((item) => {
            const variant = variantById.get(item.foodVariantId);
            return {
              ...item,
              foodName: variant
                ? (foodById.get(variant.foodId)?.name ?? variant.name)
                : 'Alimento no disponible',
              foodVariantName: variant?.name ?? '',
              foodGroups: [],
              nutrients: snapshotsByItem.get(item.id) ?? [],
              composition: (
                compositionByVariant.get(item.foodVariantId) ?? []
              ).filter((value) =>
                (snapshotsByItem.get(item.id) ?? []).some(
                  (snapshot) => snapshot.sourceId === value.sourceId,
                ),
              ),
            };
          }),
        })),
      };
    });
  }

  async replaceMeals(dietId: number, dto: ReplaceDietMealsDto, actor: AuthenticatedUser) {
    return this.dataSource.transaction(async (manager) => {
      const diet = await manager.getRepository(Diets).findOne({
        where: { id: dietId, deletedAt: IsNull() },
        lock: { mode: 'pessimistic_write' },
      });
      if (!diet) throw new NotFoundException('Plan alimenticio no encontrado.');

      const mealsRepository = manager.getRepository(DietMeals);
      const existing = await mealsRepository.find({ where: { dietId } });
      const existingById = new Map(existing.map((meal) => [meal.id, meal]));
      const submittedIds = dto.meals.flatMap((meal) =>
        meal.id == null ? [] : [meal.id],
      );
      if (
        new Set(submittedIds).size !== submittedIds.length ||
        submittedIds.some((id) => !existingById.has(id))
      ) {
        throw new BadRequestException(
          'Las comidas indicadas no corresponden al plan.',
        );
      }

      const variantIds = [
        ...new Set(
          dto.meals.flatMap((meal) =>
            meal.items.map((item) => item.foodVariantId),
          ),
        ),
      ];
      const catalog = await this.loadCatalog(manager, variantIds);
      const prepared = dto.meals.map((meal) => ({
        meal,
        items: meal.items.map((item) => {
          const data = catalog.get(item.foodVariantId);
          if (!data)
            throw new BadRequestException(
              'Variante de alimento no disponible.',
            );
          return this.calculation.calculate(item, data);
        }),
      }));

      const itemRepository = manager.getRepository(DietMealItems);
      const snapshotRepository = manager.getRepository(
        DietItemNutrientSnapshots,
      );
      if (existing.length) {
        await itemRepository.delete({
          dietMealId: In(existing.map((meal) => meal.id)),
        });
      }
      const removed = existing.filter(
        (meal) => !submittedIds.includes(meal.id),
      );
      if (removed.length)
        await mealsRepository.delete(removed.map((meal) => meal.id));

      type SavedItem = DietMealItems & {
        foodName: string;
        foodVariantName: string;
        nutrients: CalculatedNutrient[];
        foodGroups: { id: number; name: string }[];
      };
      const result: (DietMeals & { items: SavedItem[] })[] = [];
      const energyNutrient = variantIds.length
        ? await manager
            .getRepository(Nutrients)
            .findOne({ where: { code: 'energy_kcal', unit: 'kcal' } })
        : null;
      for (const [index, entry] of prepared.entries()) {
        const { meal, items } = entry;
        const previous =
          meal.id == null ? undefined : existingById.get(meal.id);
        const savedMeal = await mealsRepository.save(
          mealsRepository.create({
            ...previous,
            dietId,
            name: meal.name.trim(),
            mealTime: meal.mealTime,
            displayOrder: meal.displayOrder ?? index,
            notes: meal.notes ?? null,
            legacyFoods: meal.legacyFoods ?? null,
            foods: [
              meal.legacyFoods,
              ...items.map((item) => {
                const variant = catalog.get(item.foodVariantId)!;
                return `${variant.foodName} · ${item.quantity} ${item.unit}`;
              }),
            ]
              .filter(Boolean)
              .join('\n'),
            calories: items.length
              ? Math.round(
                  items.reduce(
                    (sum, item) =>
                      sum +
                      (item.nutrients.find(
                        (value) => value.nutrientId === energyNutrient?.id,
                      )?.amount ?? 0),
                    0,
                  ),
                )
              : (previous?.calories ?? 0),
          }),
        );
        const savedItems: SavedItem[] = [];
        for (const [itemIndex, item] of items.entries()) {
          const savedItem = await itemRepository.save(
            itemRepository.create({
              dietMealId: savedMeal.id,
              foodVariantId: item.foodVariantId,
              foodPortionId: item.foodPortionId,
              exchangeItemId: item.exchangeItemId,
              quantity: String(item.quantity),
              unit: item.unit,
              quantityGrams: String(item.quantityGrams),
              notes: meal.items[itemIndex].notes ?? null,
              sortOrder: meal.items[itemIndex].sortOrder ?? itemIndex,
            }),
          );
          if (item.nutrients.length) {
            await snapshotRepository.save(
              item.nutrients.map((nutrient) =>
                snapshotRepository.create({
                  dietMealItemId: savedItem.id,
                  nutrientId: nutrient.nutrientId,
                  sourceId: nutrient.sourceId,
                  amount: String(nutrient.amount),
                }),
              ),
            );
          }
          const variant = catalog.get(item.foodVariantId)!;
          savedItems.push({
            ...savedItem,
            foodName: variant.foodName,
            foodVariantName: variant.variantName,
            nutrients: item.nutrients,
            foodGroups: [],
          });
        }
        result.push({ ...savedMeal, items: savedItems });
      }
      return { ...diet, meals: result };
    });
  }

  private async assertDietAccess(manager: EntityManager, diet: Diets, actor: AuthenticatedUser) {
    if (actor.role === UserRole.ADMIN) return;
    if (actor.role !== UserRole.NUTRITIONIST || diet.patientId == null) {
      throw new NotFoundException('Plan alimenticio no encontrado.');
    }
    const patient = await manager.getRepository(Patients).findOne({
      where: { id: diet.patientId, nutritionistId: actor.id, deletedAt: IsNull() },
    });
    if (!patient) throw new NotFoundException('Plan alimenticio no encontrado.');
  }

  private async loadCatalog(manager: EntityManager, ids: number[]) {
    type VariantData = DietItemCatalogData & {
      foodName: string;
      variantName: string;
    };
    const result = new Map<number, VariantData>();
    if (!ids.length) return result;
    const [variants, portions, values, exchanges] = await Promise.all([
      manager
        .getRepository(FoodVariants)
        .find({ where: { id: In(ids), isActive: true } }),
      manager
        .getRepository(FoodPortions)
        .find({ where: { foodVariantId: In(ids), isActive: true } }),
      manager
        .getRepository(FoodNutrientValues)
        .find({ where: { foodVariantId: In(ids) } }),
      manager
        .getRepository(FoodExchangeItems)
        .find({ where: { foodVariantId: In(ids) } }),
    ]);
    const [foods, exchangeGroups] = await Promise.all([
      variants.length
        ? manager.getRepository(Foods).find({
            where: { id: In(variants.map((v) => v.foodId)), isActive: true },
          })
        : Promise.resolve([]),
      exchanges.length
        ? manager
            .getRepository(FoodExchanges)
            .find({ where: { id: In(exchanges.map((v) => v.foodExchangeId)) } })
        : Promise.resolve([]),
    ]);
    const systems = exchangeGroups.length
      ? await manager.getRepository(ExchangeSystems).find({
          where: {
            id: In(exchangeGroups.map((v) => v.exchangeSystemId)),
            status: 'published',
          },
        })
      : [];
    const foodById = new Map(foods.map((food) => [food.id, food]));
    const publishedSystems = new Set(systems.map((system) => system.id));
    const publishedGroups = new Set(
      exchangeGroups
        .filter((group) => publishedSystems.has(group.exchangeSystemId))
        .map((group) => group.id),
    );
    for (const variant of variants) {
      const food = foodById.get(variant.foodId);
      if (!food) continue;
      result.set(variant.id, {
        variantId: variant.id,
        foodName: food.name,
        variantName: variant.name,
        nutrients: values.filter((value) => value.foodVariantId === variant.id),
        portions: portions.filter(
          (portion) => portion.foodVariantId === variant.id,
        ),
        exchanges: exchanges
          .filter((exchange) => exchange.foodVariantId === variant.id)
          .map((exchange) => ({
            id: exchange.id,
            quantityG: exchange.quantityG,
            published: publishedGroups.has(exchange.foodExchangeId),
          })),
      });
    }
    return result;
  }
}
