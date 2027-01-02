import { BadRequestException, Injectable } from '@nestjs/common';

export interface MacroPercentages {
  protein: number;
  carbohydrate: number;
  fat: number;
}

@Injectable()
export class DietMacroTargetService {
  calculate(energyKcal: number, percentages: MacroPercentages) {
    const { protein, carbohydrate, fat } = percentages;
    const values = [protein, carbohydrate, fat];
    if (
      !Number.isFinite(energyKcal) ||
      energyKcal < 0 ||
      values.some(
        (value) => !Number.isFinite(value) || value < 0 || value > 100,
      )
    ) {
      throw new BadRequestException(
        'La energía y los porcentajes deben ser válidos.',
      );
    }
    if (Math.abs(protein + carbohydrate + fat - 100) > 0.000001) {
      throw new BadRequestException('Los porcentajes deben sumar 100.');
    }

    const round = (value: number) => Number(value.toFixed(3));
    return {
      proteinGrams: round((energyKcal * (protein / 100)) / 4),
      carbohydrateGrams: round((energyKcal * (carbohydrate / 100)) / 4),
      fatGrams: round((energyKcal * (fat / 100)) / 9),
      calculationMethod: '4-4-9',
    };
  }
}
