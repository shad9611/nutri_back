import { BadRequestException, Injectable } from '@nestjs/common';

export interface NutrientComposition {
  nutrientId: number;
  sourceId: number;
  amount: string | number;
  basisQuantity: string | number;
  basisUnit: string;
}

export interface CalculatedNutrient {
  nutrientId: number;
  sourceId: number;
  amount: number;
}

@Injectable()
export class DietNutritionCalculatorService {
  calculate(
    quantityGrams: number,
    values: NutrientComposition[],
  ): CalculatedNutrient[] {
    if (!Number.isFinite(quantityGrams) || quantityGrams <= 0) {
      throw new BadRequestException('La cantidad en gramos debe ser positiva.');
    }

    return values.map((value) => {
      const basisQuantity = Number(value.basisQuantity);
      const amountPerBasis = Number(value.amount);
      const basisInGrams = this.toGrams(basisQuantity, value.basisUnit);

      if (
        !Number.isFinite(basisQuantity) ||
        basisQuantity <= 0 ||
        !Number.isFinite(amountPerBasis) ||
        amountPerBasis < 0
      ) {
        throw new BadRequestException(
          'La composición nutricional contiene una cantidad o base inválida.',
        );
      }

      const calculatedAmount = (quantityGrams / basisInGrams) * amountPerBasis;
      if (
        !Number.isFinite(calculatedAmount) ||
        calculatedAmount > 99999999.999999
      ) {
        throw new BadRequestException(
          'El aporte calculado está fuera del rango permitido.',
        );
      }

      return {
        nutrientId: value.nutrientId,
        sourceId: value.sourceId,
        amount: Number(calculatedAmount.toFixed(6)),
      };
    });
  }

  private toGrams(quantity: number, unit: string): number {
    const normalizedUnit = unit.trim().toLowerCase();

    switch (normalizedUnit) {
      case 'g':
      case 'gram':
      case 'grams':
      case 'gramo':
      case 'gramos':
        return quantity;
      case 'kg':
      case 'kilogram':
      case 'kilograms':
      case 'kilogramo':
      case 'kilogramos':
        return quantity * 1000;
      case 'mg':
      case 'milligram':
      case 'milligrams':
      case 'miligramo':
      case 'miligramos':
        return quantity / 1000;
      default:
        throw new BadRequestException(
          `No se puede convertir la base nutricional "${unit}" a gramos.`,
        );
    }
  }
}
