import { BadRequestException } from '@nestjs/common';
import { FoodNutrientValues } from '../entities/nutrition-catalog.entity';
import { DietNutritionCalculatorService } from './diet-nutrition-calculator.service';

describe('DietNutritionCalculatorService', () => {
  const service = new DietNutritionCalculatorService();

  const nutrientValue = (
    amount: string,
    basisQuantity: string,
    basisUnit: string,
  ) =>
    ({
      nutrientId: 12,
      sourceId: 4,
      amount,
      basisQuantity,
      basisUnit,
    }) as FoodNutrientValues;

  it('scales nutrient values from a 100 g basis', () => {
    expect(service.calculate(150, [nutrientValue('20', '100', 'g')])).toEqual([
      { nutrientId: 12, sourceId: 4, amount: 30 },
    ]);
  });

  it('converts kg and mg bases explicitly', () => {
    expect(
      service.calculate(250, [
        nutrientValue('80', '1', 'kg'),
        nutrientValue('8', '100000', 'mg'),
      ]),
    ).toEqual([
      { nutrientId: 12, sourceId: 4, amount: 20 },
      { nutrientId: 12, sourceId: 4, amount: 20 },
    ]);
  });

  it('rejects non-mass bases rather than assuming a density', () => {
    expect(() =>
      service.calculate(100, [nutrientValue('10', '100', 'ml')]),
    ).toThrow(BadRequestException);
  });

  it('rejects invalid quantities and bases', () => {
    expect(() => service.calculate(0, [])).toThrow(BadRequestException);
    expect(() =>
      service.calculate(100, [nutrientValue('10', '0', 'g')]),
    ).toThrow(BadRequestException);
  });
});
