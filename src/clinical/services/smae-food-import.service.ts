import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { DataSource, In } from 'typeorm';
import { ImportSmaeFoodDto } from '../dto/import-smae-food.dto';
import {
  FoodGroupAssignments,
  FoodGroups,
  FoodNutrientValues,
  Foods,
  FoodPortions,
  FoodVariants,
  Nutrients,
  NutritionSources,
} from '../entities/nutrition-catalog.entity';
import { CATALOG_NUTRIENTS } from './manual-food.service';
import { smaeOptions, smaePortions } from './smae-food-adapter';
import { SmaeCatalogService } from './smae-catalog.service';

@Injectable()
export class SmaeFoodImportService {
  constructor(
    private readonly catalog: SmaeCatalogService,
    private readonly data: DataSource,
  ) {}

  status() {
    return { configured: this.catalog.isConfigured() };
  }
  async editions() {
    return smaeOptions(await this.catalog.listEditions());
  }
  async foods(editionId: string, q?: string, page = 1) {
    return smaeOptions(
      await this.catalog.listFoods({ editionId, q, page, pageSize: 20 }),
    );
  }
  async groups(editionId: string) {
    return smaeOptions(await this.catalog.listFoodGroups(editionId));
  }
  async subgroups(groupId: string) {
    return smaeOptions(await this.catalog.listFoodSubgroups({ groupId }));
  }

  async preview(editionId: string, foodId: string, externalGroupId?: string) {
    const [raw, links, imported] = await Promise.all([
      this.catalog.getFoodNutritionalData(foodId),
      externalGroupId
        ? this.data.query<{ food_group_id: number }[]>(
            'SELECT food_group_id FROM smae_group_links WHERE edition_id = ? AND external_group_id = ?',
            [editionId, externalGroupId],
          )
        : Promise.resolve([]),
      this.data.query<{ food_id: number }[]>(
        `SELECT link.food_id FROM smae_food_links link
         INNER JOIN foods food ON food.id = link.food_id AND food.is_active = 1
         WHERE link.edition_id = ? AND link.external_food_id = ?`,
        [editionId, foodId],
      ),
    ]);
    return {
      portions: smaePortions(raw, foodId),
      localGroupId: links[0]?.food_group_id ?? null,
      importedFoodId: imported[0]?.food_id ?? null,
    };
  }

  async import(dto: ImportSmaeFoodDto) {
    let reference:
      Awaited<ReturnType<SmaeFoodImportService['foods']>>[number] | undefined;
    for (let page = 1; page <= 5 && !reference; page++) {
      const results = await this.foods(dto.editionId, dto.name, page);
      reference = results.find((item) => item.id === dto.foodId);
      if (results.length < 20) break;
    }
    if (!reference)
      throw new NotFoundException(
        'El alimento no aparece en la edición SMAE seleccionada.',
      );
    const sourceFood = reference;
    if (!sourceFood.name.trim() || sourceFood.name.length > 200)
      throw new BadRequestException(
        'El nombre SMAE no es compatible con el catálogo local.',
      );
    const portions = smaePortions(
      await this.catalog.getFoodNutritionalData(dto.foodId, dto.portionId),
      dto.foodId,
    );
    const portion = portions.find((item) => item.id === dto.portionId);
    if (
      !portion ||
      portion.netWeightG > 999999.999999 ||
      Object.values(portion.nutrients).some(
        (amount) => amount > 99999999.999999,
      )
    ) {
      throw new BadRequestException(
        'La porción no tiene peso neto y composición completos compatibles.',
      );
    }
    return this.data.transaction(async (manager) => {
      const existing = await manager.query<
        { food_id: number; food_variant_id: number }[]
      >(
        'SELECT food_id, food_variant_id FROM smae_food_links WHERE edition_id = ? AND external_food_id = ?',
        [dto.editionId, dto.foodId],
      );
      if (existing.length) {
        const foods = manager.getRepository(Foods);
        const food = await foods.findOneByOrFail({ id: existing[0].food_id });
        if (!food.isActive) {
          food.isActive = true;
          await manager
            .getRepository(FoodVariants)
            .update(existing[0].food_variant_id, { isActive: true });
          await foods.save(food);
        }
        return food;
      }
      const groups = manager.getRepository(FoodGroups);
      const group = await groups.findOneBy({
        id: dto.localGroupId,
        isActive: true,
      });
      if (
        !group ||
        (await groups.countBy({ parentId: group.id, isActive: true }))
      ) {
        throw new NotFoundException(
          'Selecciona un grupo o subgrupo local disponible.',
        );
      }
      const mappings: { externalId: string; localId: number }[] = [];
      if (sourceFood.groupId)
        mappings.push({
          externalId: sourceFood.groupId,
          localId: group.parentId ?? group.id,
        });
      if (sourceFood.subgroupId)
        mappings.push({ externalId: sourceFood.subgroupId, localId: group.id });
      for (const mapping of mappings) {
        const links = await manager.query<{ food_group_id: number }[]>(
          'SELECT food_group_id FROM smae_group_links WHERE edition_id = ? AND external_group_id = ?',
          [dto.editionId, mapping.externalId],
        );
        if (links.length && links[0].food_group_id !== mapping.localId)
          throw new ConflictException(
            'Este grupo SMAE ya está asociado a otro grupo local.',
          );
        if (!links.length)
          await manager.query(
            'INSERT INTO smae_group_links (edition_id, external_group_id, food_group_id) VALUES (?, ?, ?)',
            [dto.editionId, mapping.externalId, mapping.localId],
          );
      }
      const sources = manager.getRepository(NutritionSources);
      await sources
        .createQueryBuilder()
        .insert()
        .values({
          code: `smae-${dto.editionId}`,
          name: `SMAE ${dto.editionId}`,
          version: dto.editionId,
        })
        .orIgnore()
        .updateEntity(false)
        .execute();
      const source = await sources.findOneByOrFail({
        code: `smae-${dto.editionId}`,
      });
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
      const code = `smae-${randomUUID()}`;
      const foods = manager.getRepository(Foods);
      const food = await foods.save(
        foods.create({
          code,
          name: sourceFood.name.trim(),
          description: null,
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
      await manager.getRepository(FoodGroupAssignments).save({
        foodId: food.id,
        foodGroupId: group.id,
        assignmentType: 'smae',
        sourceId: source.id,
      });
      const values = manager.getRepository(FoodNutrientValues);
      await values.save(
        CATALOG_NUTRIENTS.map(({ code: nutrientCode }) => {
          const definition = definitions.find(
            (item) => item.code === nutrientCode,
          )!;
          return values.create({
            foodVariantId: variant.id,
            nutrientId: definition.id,
            sourceId: source.id,
            amount: portion.nutrients[nutrientCode].toFixed(6),
            basisQuantity: portion.netWeightG.toFixed(6),
            basisUnit: 'g',
          });
        }),
      );
      const portionsRepo = manager.getRepository(FoodPortions);
      await portionsRepo.save(
        portionsRepo.create({
          foodVariantId: variant.id,
          code: 'smae-portion',
          name: portion.label.slice(0, 150),
          quantity: '1',
          unit: 'porción',
          gramsEquivalent: portion.netWeightG.toFixed(3),
          isDefault: true,
          isActive: true,
        }),
      );
      await manager.query(
        `INSERT INTO smae_food_links (edition_id, external_food_id, external_portion_id, external_group_id, external_subgroup_id, food_id, food_variant_id)
        VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          dto.editionId,
          dto.foodId,
          dto.portionId,
          sourceFood.groupId,
          sourceFood.subgroupId,
          food.id,
          variant.id,
        ],
      );
      return food;
    });
  }
}
