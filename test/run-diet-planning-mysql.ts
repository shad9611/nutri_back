import 'reflect-metadata';
import assert from 'node:assert/strict';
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

async function main() {
  const name = process.env.MYSQL_DATABASE ?? '';
  if (
    process.env.NUTRI_TEST_MYSQL !== '1' ||
    (name !== 'nutritrack_test' &&
      !/^nutri_integration_test_[a-z0-9_]+$/.test(name))
  ) {
    throw new Error(
      'Se requiere una base temporal de pruebas indicada explícitamente.',
    );
  }
  if (!process.env.MYSQL_HOST || !process.env.MYSQL_USER) {
    throw new Error('Falta la conexión de MySQL de pruebas.');
  }
  const database = (await import('../src/database/data-source')).default;
  await database.initialize();
  try {
    const tables: unknown = await database.query('SHOW TABLES');
    if (!Array.isArray(tables) || tables.length) {
      throw new Error('La base de pruebas debe estar vacía. No se modificó.');
    }
    const migrations = await database.runMigrations({ transaction: 'none' });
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
    const planning = new DietMealPlanningService(
      database,
      new DietItemCalculationService(new DietNutritionCalculatorService()),
    );
    const meal = {
      name: 'Desayuno',
      mealTime: '08:00',
      items: [{ foodVariantId: variant.id, quantity: 150, unit: 'g' as const }],
    };
    await planning.replaceMeals(diet.id, { meals: [meal] });
    const editor = await planning.getEditor(diet.id);
    assert.equal(editor.meals[0].calories, 120);
    assert.equal(Number(editor.meals[0].items[0].quantityGrams), 150);
    assert.equal(await database.getRepository(DietMealItems).count(), 1);
    assert.equal(
      await database.getRepository(DietItemNutrientSnapshots).count(),
      1,
    );
    await assert.rejects(
      planning.replaceMeals(diet.id, {
        meals: [
          { ...meal, items: [{ foodVariantId: 0, quantity: 1, unit: 'g' }] },
        ],
      }),
    );
    const unchanged = await planning.getEditor(diet.id);
    assert.equal(Number(unchanged.meals[0].items[0].quantityGrams), 150);
    process.stdout.write(
      JSON.stringify({
        migrations: migrations.length,
        persistence: 'ok',
        recalculation: 'ok',
        invalidReplacement: 'unchanged',
      }) + '\n',
    );
  } finally {
    await database.destroy();
  }
}

main().catch((error: Error) => {
  // Only report the failure message, never connection options.
  process.stderr.write(error.message + '\n');
  process.exitCode = 1;
});
