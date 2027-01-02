import { BadRequestException } from '@nestjs/common';
import { PlanDietMealItemDto } from '../dto/plan-diet-meal-item.dto';
import { DietItemCalculationService } from './diet-item-calculation.service';
import { DietNutritionCalculatorService } from './diet-nutrition-calculator.service';

describe('DietItemCalculationService', () => {
  const service = new DietItemCalculationService(
    new DietNutritionCalculatorService(),
  );
  const catalog = {
    variantId: 4,
    nutrients: [
      {
        nutrientId: 2,
        sourceId: 1,
        amount: '80',
        basisQuantity: '100',
        basisUnit: 'g',
      },
    ],
    portions: [{ id: 3, gramsEquivalent: '50' }],
    exchanges: [{ id: 6, quantityG: '25', published: true }],
  };
  const item: PlanDietMealItemDto = {
    foodVariantId: 4,
    quantity: 2,
    unit: 'portion',
    foodPortionId: 3,
  };

  it('calcula gramos y nutrientes de porciones', () => {
    expect(service.calculate(item, catalog)).toMatchObject({
      quantityGrams: 100,
      foodPortionId: 3,
      nutrients: [{ nutrientId: 2, sourceId: 1, amount: 80 }],
    });
  });

  it('convierte equivalentes publicados', () => {
    expect(
      service.calculate(
        { ...item, unit: 'exchange', foodPortionId: null, exchangeItemId: 6 },
        catalog,
      ),
    ).toMatchObject({ quantityGrams: 50, nutrients: [{ amount: 40 }] });
  });

  it('rechaza referencias incompatibles y fuentes ambiguas', () => {
    expect(() =>
      service.calculate({ ...item, foodPortionId: 99 }, catalog),
    ).toThrow(BadRequestException);
    expect(() => service.calculate(item, { ...catalog, variantId: 9 })).toThrow(
      BadRequestException,
    );
    expect(() =>
      service.calculate(item, {
        ...catalog,
        nutrients: [
          ...catalog.nutrients,
          { ...catalog.nutrients[0], sourceId: 2 },
        ],
      }),
    ).toThrow(BadRequestException);
    expect(() =>
      service.calculate(
        { ...item, unit: 'exchange', foodPortionId: null, exchangeItemId: 6 },
        {
          ...catalog,
          exchanges: [{ ...catalog.exchanges[0], published: false }],
        },
      ),
    ).toThrow(BadRequestException);
  });
});
