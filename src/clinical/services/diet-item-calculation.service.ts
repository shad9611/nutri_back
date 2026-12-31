import { BadRequestException, Injectable } from '@nestjs/common';
import { PlanDietMealItemDto } from '../dto/plan-diet-meal-item.dto';
import {
  DietNutritionCalculatorService,
  NutrientComposition,
} from './diet-nutrition-calculator.service';

export interface DietItemCatalogData {
  variantId: number;
  nutrients: NutrientComposition[];
  portions: { id: number; gramsEquivalent: string | number }[];
  exchanges: { id: number; quantityG: string | number; published: boolean }[];
}

@Injectable()
export class DietItemCalculationService {
  constructor(private readonly calculator: DietNutritionCalculatorService) {}

  calculate(item: PlanDietMealItemDto, catalog: DietItemCatalogData) {
    if (item.foodVariantId !== catalog.variantId) {
      throw new BadRequestException('La variante no coincide con el catálogo.');
    }
    if (!Number.isFinite(item.quantity) || item.quantity <= 0) {
      throw new BadRequestException('La cantidad debe ser positiva.');
    }

    let gramsPerUnit = 1;
    if (item.unit === 'g') {
      if (item.foodPortionId != null || item.exchangeItemId != null) {
        throw new BadRequestException(
          'Los gramos no admiten porciones ni equivalentes.',
        );
      }
    } else if (item.unit === 'portion') {
      const portion = catalog.portions.find(
        (value) => value.id === item.foodPortionId,
      );
      if (!portion || item.exchangeItemId != null) {
        throw new BadRequestException('Selecciona una porción de la variante.');
      }
      gramsPerUnit = Number(portion.gramsEquivalent);
    } else if (item.unit === 'exchange') {
      const exchange = catalog.exchanges.find(
        (value) => value.id === item.exchangeItemId,
      );
      if (!exchange?.published || item.foodPortionId != null) {
        throw new BadRequestException(
          'Selecciona un equivalente publicado de la variante.',
        );
      }
      gramsPerUnit = Number(exchange.quantityG);
    } else {
      throw new BadRequestException('Unidad de alimento desconocida.');
    }

    const quantityGrams = Number((item.quantity * gramsPerUnit).toFixed(3));
    if (
      !Number.isFinite(quantityGrams) ||
      quantityGrams <= 0 ||
      quantityGrams > 999999999.999
    ) {
      throw new BadRequestException(
        'La cantidad normalizada está fuera del rango permitido.',
      );
    }

    const sources = new Set(catalog.nutrients.map((value) => value.sourceId));
    const sourceId =
      item.nutritionSourceId ??
      (sources.size === 1 ? [...sources][0] : undefined);
    if (sourceId === undefined || !sources.has(sourceId)) {
      throw new BadRequestException(
        'Selecciona una fuente nutricional disponible.',
      );
    }
    const composition = catalog.nutrients.filter(
      (value) => value.sourceId === sourceId,
    );
    if (
      new Set(composition.map((value) => value.nutrientId)).size !==
      composition.length
    ) {
      throw new BadRequestException(
        'La fuente contiene nutrientes duplicados.',
      );
    }
    return {
      foodVariantId: item.foodVariantId,
      quantity: item.quantity,
      unit: item.unit,
      foodPortionId: item.foodPortionId ?? null,
      exchangeItemId: item.exchangeItemId ?? null,
      quantityGrams,
      nutrients: this.calculator.calculate(quantityGrams, composition),
    };
  }
}
