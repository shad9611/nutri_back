import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { UpdateCatalogFoodDto } from '../dto/update-catalog-food.dto';
import { DietMealItems } from '../entities/diet-planning.entity';
import {
  FoodGroupAssignments,
  FoodGroups,
  FoodNutrientValues,
  Foods,
  FoodVariants,
  Nutrients,
  NutritionSources,
} from '../entities/nutrition-catalog.entity';
import { CATALOG_NUTRIENTS } from './manual-food.service';
import { removeDefaultPortion, saveManualPortion } from './manual-food-portion';

@Injectable()
export class CatalogFoodManagementService {
  constructor(private readonly data: DataSource) {}

  update(id: number, dto: UpdateCatalogFoodDto) {
    return this.data.transaction(async (manager) => {
      const foods = manager.getRepository(Foods);
      const food = await foods.findOne({
        where: { id, isActive: true },
        lock: { mode: 'pessimistic_write' },
      });
      if (!food) throw new NotFoundException('Alimento no encontrado.');
      const variants = manager.getRepository(FoodVariants);
      const variant = await variants.findOne({
        where: { foodId: id, isActive: true },
        order: { id: 'ASC' },
      });
      if (!variant)
        throw new NotFoundException('Variante de alimento no encontrada.');

      if (dto.name != null) {
        food.name = dto.name.trim();
        variant.name = food.name;
      }
      if (dto.description !== undefined)
        food.description = dto.description?.trim() || null;
      if (dto.foodType != null) food.foodType = dto.foodType;
      if (dto.specifications !== undefined)
        food.specifications = dto.specifications?.trim() || null;
      if (dto.preparationMethod !== undefined)
        variant.preparation = dto.preparationMethod?.trim() || null;
      if (dto.preparationInstructions !== undefined)
        variant.preparationInstructions =
          dto.preparationInstructions?.trim() || null;
      if (dto.edibleState !== undefined)
        variant.edibleState = dto.edibleState?.trim() || null;

      if (dto.groupId != null) {
        const groups = manager.getRepository(FoodGroups);
        const group = await groups.findOneBy({
          id: dto.groupId,
          isActive: true,
        });
        if (
          !group ||
          (await groups.countBy({ parentId: group.id, isActive: true }))
        ) {
          throw new BadRequestException(
            'Selecciona un grupo o subgrupo disponible.',
          );
        }
        const assignments = manager.getRepository(FoodGroupAssignments);
        const current = await assignments.findBy({ foodId: id });
        if (!current.some((item) => item.foodGroupId === group.id)) {
          await assignments.delete({ foodId: id });
          await assignments.save({
            foodId: id,
            foodGroupId: group.id,
            assignmentType: 'manual',
            sourceId: null,
          });
        }
      }

      const fields = CATALOG_NUTRIENTS.filter(
        ({ field }) => dto[field] != null,
      );
      if (fields.length && fields.length !== CATALOG_NUTRIENTS.length) {
        throw new BadRequestException(
          'Proporciona los cuatro valores nutricionales para actualizar la composición.',
        );
      }
      if (fields.length) {
        const sources = manager.getRepository(NutritionSources);
        await sources
          .createQueryBuilder()
          .insert()
          .values({ code: 'manual', name: 'Captura manual', version: '1' })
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
        const definitions = await nutrients.findBy({
          code: In(CATALOG_NUTRIENTS.map(({ code }) => code)),
        });
        const values = manager.getRepository(FoodNutrientValues);
        await values.delete({ foodVariantId: variant.id, sourceId: source.id });
        await values.save(
          CATALOG_NUTRIENTS.map(({ code, field }) =>
            values.create({
              foodVariantId: variant.id,
              sourceId: source.id,
              nutrientId: definitions.find((item) => item.code === code)!.id,
              amount: String(dto[field]),
              basisQuantity: '100',
              basisUnit: 'g',
            }),
          ),
        );
      }
      if (dto.removePortion) await removeDefaultPortion(manager, variant.id);
      await saveManualPortion(
        manager,
        variant.id,
        dto.portionName,
        dto.portionGrams,
      );
      await variants.save(variant);
      return foods.save(food);
    });
  }

  remove(id: number) {
    return this.data.transaction(async (manager) => {
      const foods = manager.getRepository(Foods);
      const food = await foods.findOne({
        where: { id, isActive: true },
        lock: { mode: 'pessimistic_write' },
      });
      if (!food) throw new NotFoundException('Alimento no encontrado.');
      const variants = manager.getRepository(FoodVariants);
      const items = await variants.findBy({ foodId: id });
      if (
        items.length &&
        (await manager
          .getRepository(DietMealItems)
          .countBy({ foodVariantId: In(items.map((item) => item.id)) }))
      ) {
        throw new ConflictException(
          'Este alimento está vinculado a un plan y no se puede eliminar.',
        );
      }
      await variants
        .createQueryBuilder()
        .update()
        .set({ isActive: false })
        .where('food_id = :id', { id })
        .updateEntity(false)
        .execute();
      food.isActive = false;
      await foods.save(food);
      return { id };
    });
  }
}
