import { randomUUID } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { CreateManualFoodDto } from '../dto/create-manual-food.dto';
import {
  FoodGroupAssignments,
  FoodGroups,
  FoodNutrientValues,
  Foods,
  FoodVariants,
  Nutrients,
  NutritionSources,
} from '../entities/nutrition-catalog.entity';

const MANUAL_NUTRIENTS = [
  {
    code: 'energy_kcal',
    name: 'Energía',
    unit: 'kcal',
    nutrientType: 'energy',
    field: 'energyKcal',
  },
  {
    code: 'protein_g',
    name: 'Proteínas',
    unit: 'g',
    nutrientType: 'macronutrient',
    field: 'proteinG',
  },
  {
    code: 'carbohydrate_g',
    name: 'Carbohidratos',
    unit: 'g',
    nutrientType: 'macronutrient',
    field: 'carbohydrateG',
  },
  {
    code: 'fat_g',
    name: 'Lípidos',
    unit: 'g',
    nutrientType: 'macronutrient',
    field: 'fatG',
  },
] as const;

@Injectable()
export class ManualFoodService {
  constructor(private readonly dataSource: DataSource) {}

  create(dto: CreateManualFoodDto) {
    return this.dataSource.transaction(async (manager) => {
      if (dto.groupId !== undefined) {
        const group = await manager.getRepository(FoodGroups).findOne({
          where: { id: dto.groupId, isActive: true },
        });
        if (!group)
          throw new NotFoundException('Grupo de alimentos no encontrado.');
      }

      const sources = manager.getRepository(NutritionSources);
      await sources
        .createQueryBuilder()
        .insert()
        .values({
          code: 'manual',
          name: 'Captura manual',
          version: '1',
        })
        .orIgnore()
        .execute();
      const source = await sources.findOneByOrFail({ code: 'manual' });
      const nutrients = manager.getRepository(Nutrients);
      await nutrients
        .createQueryBuilder()
        .insert()
        .values(
          MANUAL_NUTRIENTS.map(({ code, name, unit, nutrientType }) => ({
            code,
            name,
            unit,
            nutrientType,
          })),
        )
        .orIgnore()
        .execute();
      const definitions = await nutrients.find({
        where: { code: In(MANUAL_NUTRIENTS.map(({ code }) => code)) },
      });
      const code = `manual-${randomUUID()}`;
      const foods = manager.getRepository(Foods);
      const food = await foods.save(
        foods.create({
          code,
          name: dto.name.trim(),
          description: dto.description?.trim() || null,
          defaultUnit: 'g',
          isActive: true,
        }),
      );
      const variants = manager.getRepository(FoodVariants);
      const variant = await variants.save(
        variants.create({
          foodId: food.id,
          code: `${code}-default`,
          name: food.name,
          preparation: null,
          edibleState: null,
          isActive: true,
        }),
      );
      if (dto.groupId !== undefined) {
        await manager.getRepository(FoodGroupAssignments).save({
          foodId: food.id,
          foodGroupId: dto.groupId,
          assignmentType: 'manual',
          sourceId: source.id,
        });
      }
      const values = manager.getRepository(FoodNutrientValues);
      await values.save(
        MANUAL_NUTRIENTS.map(({ code: nutrientCode, field }) => {
          const nutrient = definitions.find(
            (item) => item.code === nutrientCode,
          )!;
          return values.create({
            foodVariantId: variant.id,
            nutrientId: nutrient.id,
            sourceId: source.id,
            amount: String(dto[field]),
            basisQuantity: '100',
            basisUnit: 'g',
          });
        }),
      );
      return food;
    });
  }
}
