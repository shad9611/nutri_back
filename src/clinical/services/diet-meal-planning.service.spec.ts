import { BadRequestException, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Diets } from '../entities/diet.entity';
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
import { DietItemCalculationService } from './diet-item-calculation.service';
import { DietNutritionCalculatorService } from './diet-nutrition-calculator.service';
import { DietMealPlanningService } from './diet-meal-planning.service';

describe('DietMealPlanningService', () => {
  const repository = () => ({
    findOne: jest.fn().mockResolvedValue(null),
    find: jest.fn().mockResolvedValue([]),
    create: jest.fn((value) => value),
    save: jest.fn(async (value) =>
      Array.isArray(value) ? value : { ...value, id: value.id ?? 10 },
    ),
    delete: jest.fn().mockResolvedValue({}),
  });

  const setup = () => {
    const entities = [
      Diets,
      DietMeals,
      DietMealItems,
      DietItemNutrientSnapshots,
      FoodVariants,
      FoodPortions,
      FoodNutrientValues,
      FoodExchangeItems,
      Foods,
      FoodExchanges,
      ExchangeSystems,
      Nutrients,
    ];
    const repos = new Map(entities.map((entity) => [entity, repository()]));
    const get = (entity: (typeof entities)[number]) => repos.get(entity)!;
    const transaction = jest.fn(async (work) => work({ getRepository: get }));
    const service = new DietMealPlanningService(
      { transaction } as unknown as DataSource,
      new DietItemCalculationService(new DietNutritionCalculatorService()),
    );
    return { service, get, transaction };
  };

  it('rechaza un plan inexistente antes de escribir', async () => {
    const { service, get } = setup();
    await expect(service.replaceMeals(1, { meals: [] })).rejects.toThrow(
      NotFoundException,
    );
    expect(get(DietMealItems).delete).not.toHaveBeenCalled();
  });

  it('rechaza identificadores de comidas repetidos', async () => {
    const { service, get } = setup();
    get(Diets).findOne.mockResolvedValue({ id: 1 });
    get(DietMeals).find.mockResolvedValue([{ id: 2 }]);
    const meal = { id: 2, name: 'Desayuno', mealTime: '08:00', items: [] };
    await expect(
      service.replaceMeals(1, { meals: [meal, meal] }),
    ).rejects.toThrow(BadRequestException);
    expect(get(DietMealItems).delete).not.toHaveBeenCalled();
  });

  it('reconstruye el editor con los valores guardados', async () => {
    const { service, get } = setup();
    get(Diets).findOne.mockResolvedValue({ id: 1, name: 'Plan' });
    get(DietMeals).find.mockResolvedValue([{ id: 2, name: 'Desayuno' }]);
    get(DietMealItems).find.mockResolvedValue([
      { id: 5, dietMealId: 2, foodVariantId: 4 },
    ]);
    get(DietItemNutrientSnapshots).find.mockResolvedValue([
      { dietMealItemId: 5, sourceId: 2, amount: '120' },
    ]);
    get(FoodVariants).find.mockResolvedValue([
      { id: 4, foodId: 3, name: 'Cocido' },
    ]);
    get(Foods).find.mockResolvedValue([{ id: 3, name: 'Arroz' }]);
    await expect(service.getEditor(1)).resolves.toMatchObject({
      id: 1,
      meals: [
        {
          id: 2,
          items: [
            {
              foodName: 'Arroz',
              foodVariantName: 'Cocido',
              nutrients: [{ sourceId: 2, amount: '120' }],
            },
          ],
        },
      ],
    });
  });

  it('guarda comidas y composición calculada dentro de la transacción', async () => {
    const { service, get, transaction } = setup();
    get(Diets).findOne.mockResolvedValue({ id: 1 });
    get(FoodVariants).find.mockResolvedValue([{ id: 4, foodId: 3 }]);
    get(Foods).find.mockResolvedValue([{ id: 3, name: 'Arroz' }]);
    get(FoodNutrientValues).find.mockResolvedValue([
      {
        foodVariantId: 4,
        nutrientId: 7,
        sourceId: 2,
        amount: '80',
        basisQuantity: '100',
        basisUnit: 'g',
      },
    ]);
    get(Nutrients).findOne.mockResolvedValue({ id: 7 });
    const result = await service.replaceMeals(1, {
      meals: [
        {
          name: 'Desayuno',
          mealTime: '08:00',
          items: [{ foodVariantId: 4, quantity: 150, unit: 'g' }],
        },
      ],
    });
    expect(transaction).toHaveBeenCalledTimes(1);
    expect(result.meals[0]).toMatchObject({
      calories: 120,
      items: [{ foodName: 'Arroz', quantityGrams: '150' }],
    });
    expect(get(DietItemNutrientSnapshots).save).toHaveBeenCalledWith([
      expect.objectContaining({ nutrientId: 7, sourceId: 2, amount: '120' }),
    ]);
  });
});
