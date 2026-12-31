import 'reflect-metadata';
import { Diets } from '../src/clinical/entities/diet.entity';
import {
  DietItemNutrientSnapshots,
  DietMealItems,
} from '../src/clinical/entities/diet-planning.entity';
import {
  Foods,
  FoodVariants,
  FoodNutrientValues,
  Nutrients,
  NutritionSources,
} from '../src/clinical/entities/nutrition-catalog.entity';
import { DietMealPlanningService } from '../src/clinical/services/diet-meal-planning.service';
import { DietItemCalculationService } from '../src/clinical/services/diet-item-calculation.service';
import { DietNutritionCalculatorService } from '../src/clinical/services/diet-nutrition-calculator.service';
import type { DataSource } from 'typeorm';

// This suite requires an empty, disposable database selected explicitly by the caller.
const describeDatabase =
  process.env.NUTRI_TEST_MYSQL === '1' ? describe : describe.skip;

describeDatabase('Planificación con MySQL temporal', () => {
  let database: DataSource;
  let planning: DietMealPlanningService;
  let dietId: number;
  let variantId: number;

  beforeAll(async () => {
    const name = process.env.MYSQL_DATABASE ?? '';
    if (name !== 'nutritrack_test' && !/^nutri_integration_test_[a-z0-9_]+$/.test(name)) {
      throw new Error(
        'La base debe ser nutritrack_test o nutri_integration_test_*.',
      );
    }
    if (!process.env.MYSQL_HOST || !process.env.MYSQL_USER) {
      throw new Error('Falta la conexión de MySQL de pruebas.');
    }
    database = (await import('../src/database/data-source')).default;
    await database.initialize();
    const tables: unknown = await database.query('SHOW TABLES');
    if (!Array.isArray(tables) || tables.length !== 0) {
      throw new Error('La base de pruebas debe estar vacía.');
    }
    await database.runMigrations({ transaction: 'none' });

    const source = await database.getRepository(NutritionSources).save({
      code: 'test_source',
      name: 'Fuente de prueba',
      version: '1',
    });
    const nutrient = await database.getRepository(Nutrients).save({
      code: 'energy_kcal',
      name: 'Energía',
      unit: 'kcal',
      nutrientType: 'energy',
    });
    const food = await database.getRepository(Foods).save({
      code: 'test_food',
      name: 'Arroz',
      defaultUnit: 'g',
    });
    const variant = await database.getRepository(FoodVariants).save({
      foodId: food.id,
      code: 'test_variant',
      name: 'Cocido',
    });
    await database.getRepository(FoodNutrientValues).save({
      foodVariantId: variant.id,
      nutrientId: nutrient.id,
      sourceId: source.id,
      amount: '80',
      basisQuantity: '100',
      basisUnit: 'g',
    });
    const diet = await database.getRepository(Diets).save({
      name: 'Plan de prueba',
      startDate: new Date('2026-01-01'),
      calories: 2000,
      status: 'draft',
    });
    dietId = diet.id;
    variantId = variant.id;
    planning = new DietMealPlanningService(
      database,
      new DietItemCalculationService(new DietNutritionCalculatorService()),
    );
  }, 120000);

  afterAll(async () => {
    if (database?.isInitialized) await database.destroy();
  });

  it('guarda, recupera y conserva el plan ante una sustitución inválida', async () => {
    const meals = [
      {
        name: 'Desayuno',
        mealTime: '08:00',
        items: [
          { foodVariantId: variantId, quantity: 150, unit: 'g' as const },
        ],
      },
    ];
    await planning.replaceMeals(dietId, { meals });
    const editor = await planning.getEditor(dietId);
    expect(editor.meals[0].calories).toBe(120);
    expect(editor.meals[0].items[0].quantityGrams).toBe('150.000');
    expect(await database.getRepository(DietMealItems).count()).toBe(1);
    expect(
      await database.getRepository(DietItemNutrientSnapshots).count(),
    ).toBe(1);

    await expect(
      planning.replaceMeals(dietId, {
        meals: [
          {
            ...meals[0],
            items: [{ foodVariantId: 0, quantity: 1, unit: 'g' }],
          },
        ],
      }),
    ).rejects.toThrow();
    const unchanged = await planning.getEditor(dietId);
    expect(unchanged.meals[0].items[0].quantityGrams).toBe('150.000');
  });
});
