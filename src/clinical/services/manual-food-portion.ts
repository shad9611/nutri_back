import { ConflictException, BadRequestException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { DietMealItems } from '../entities/diet-planning.entity';
import { FoodPortions } from '../entities/nutrition-catalog.entity';

export async function saveManualPortion(
  manager: EntityManager,
  variantId: number,
  name?: string,
  grams?: number,
) {
  if (name === undefined && grams === undefined) return;
  if (
    !name?.trim() ||
    grams === undefined ||
    grams === null ||
    !Number.isFinite(grams) ||
    grams <= 0
  ) {
    throw new BadRequestException('Indica el nombre y el peso de la porción.');
  }
  const portions = manager.getRepository(FoodPortions);
  const existing = await portions.findOneBy({
    foodVariantId: variantId,
    code: 'manual-portion',
  });
  if (
    existing &&
    Number(existing.gramsEquivalent) !== grams &&
    (await manager
      .getRepository(DietMealItems)
      .countBy({ foodPortionId: existing.id }))
  ) {
    throw new ConflictException(
      'La porción ya se utiliza en un plan. Conserva su peso para mantener las cantidades registradas.',
    );
  }
  await portions
    .createQueryBuilder()
    .update()
    .set({ isDefault: false })
    .where('food_variant_id = :variantId', { variantId })
    .updateEntity(false)
    .execute();
  await portions.save(
    portions.create({
      ...(existing ?? {}),
      foodVariantId: variantId,
      code: 'manual-portion',
      name: name.trim(),
      quantity: '1',
      unit: 'porción',
      gramsEquivalent: String(grams),
      isDefault: true,
      isActive: true,
    }),
  );
}

export async function removeDefaultPortion(
  manager: EntityManager,
  variantId: number,
) {
  const portions = manager.getRepository(FoodPortions);
  const portion = await portions.findOneBy({
    foodVariantId: variantId,
    isDefault: true,
    isActive: true,
  });
  if (!portion) return;
  if (
    await manager
      .getRepository(DietMealItems)
      .countBy({ foodPortionId: portion.id })
  ) {
    throw new ConflictException(
      'La porción está vinculada a un plan y no se puede quitar.',
    );
  }
  portion.isActive = false;
  portion.isDefault = false;
  await portions.save(portion);
}
