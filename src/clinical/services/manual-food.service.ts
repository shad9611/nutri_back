import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { CreateManualFoodDto } from '../dto/create-manual-food.dto';
import { saveManualPortion } from './manual-food-portion';
import {
  FoodGroupAssignments,
  FoodGroups,
  FoodNutrientValues,
  Foods,
  FoodVariants,
  Nutrients,
  NutritionSources,
} from '../entities/nutrition-catalog.entity';

export const CATALOG_NUTRIENTS = [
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
      const groups = manager.getRepository(FoodGroups);
      const group = await groups.findOne({
        where: { id: dto.groupId, isActive: true },
      });
      if (!group)
        throw new NotFoundException('Grupo de alimentos no encontrado.');
      if (await groups.countBy({ parentId: group.id, isActive: true })) {
        throw new BadRequestException('Selecciona un subgrupo del alimento.');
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
        .updateEntity(false)
        .execute();
      const source = await sources.findOneByOrFail({ code: 'manual' });
      const nutrients = manager.getRepository(Nutrients);
      await nutrients
        .createQueryBuilder()
        .insert()
        .values(
          CATALOG_NUTRIENTS.map(({ code, name, unit, nutrientType }) => ({
            code,
            name,
            unit,
            nutrientType,
          })),
        )
        .orIgnore()
        .updateEntity(false)
        .execute();
      const definitions = await nutrients.find({
        where: { code: In(CATALOG_NUTRIENTS.map(({ code }) => code)) },
      });
      const code = `manual-${randomUUID()}`;
      const foods = manager.getRepository(Foods);
      const food = await foods.save(
        foods.create({
          code,
          name: dto.name.trim(),
          description: dto.description?.trim() || null,
          foodType: dto.foodType ?? 'ingredient',
          specifications: dto.specifications?.trim() || null,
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
          preparation: dto.preparationMethod?.trim() || null,
          preparationInstructions: dto.preparationInstructions?.trim() || null,
          edibleState: dto.edibleState?.trim() || null,
          isActive: true,
        }),
      );
      await manager.getRepository(FoodGroupAssignments).save({
        foodId: food.id,
        foodGroupId: group.id,
        assignmentType: 'manual',
        sourceId: source.id,
      });
      await saveManualPortion(
        manager,
        variant.id,
        dto.portionName,
        dto.portionGrams,
      );
      const values = manager.getRepository(FoodNutrientValues);
      await values.save(
        CATALOG_NUTRIENTS.map(({ code: nutrientCode, field }) => {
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
