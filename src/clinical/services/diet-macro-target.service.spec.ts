import { BadRequestException } from '@nestjs/common';
import { DietMacroTargetService } from './diet-macro-target.service';

describe('DietMacroTargetService', () => {
  const service = new DietMacroTargetService();

  it('calcula gramos con los factores 4, 4 y 9', () => {
    expect(
      service.calculate(2000, { protein: 20, carbohydrate: 45, fat: 35 }),
    ).toEqual({
      proteinGrams: 100,
      carbohydrateGrams: 225,
      fatGrams: 77.778,
      calculationMethod: '4-4-9',
    });
  });

  it('rechaza porcentajes incompletos y energía inválida', () => {
    expect(() =>
      service.calculate(2000, { protein: 20, carbohydrate: 40, fat: 30 }),
    ).toThrow(BadRequestException);
    expect(() =>
      service.calculate(NaN, { protein: 20, carbohydrate: 45, fat: 35 }),
    ).toThrow(BadRequestException);
  });
});
