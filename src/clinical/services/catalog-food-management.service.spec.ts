import { ConflictException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { DietMealItems } from '../entities/diet-planning.entity';
import { Foods, FoodVariants } from '../entities/nutrition-catalog.entity';
import { CatalogFoodManagementService } from './catalog-food-management.service';

describe('CatalogFoodManagementService', () => {
  it('preserves foods referenced by a diet', async () => {
    const repositories = new Map<unknown, unknown>([
      [
        Foods,
        { findOne: jest.fn().mockResolvedValue({ id: 1, isActive: true }) },
      ],
      [
        FoodVariants,
        {
          findBy: jest.fn().mockResolvedValue([{ id: 2 }]),
          createQueryBuilder: jest.fn(),
        },
      ],
      [DietMealItems, { countBy: jest.fn().mockResolvedValue(1) }],
    ]);
    const manager = {
      getRepository: (entity: unknown) => repositories.get(entity),
    };
    const data = {
      transaction: (work: (value: typeof manager) => unknown) => work(manager),
    } as unknown as DataSource;
    await expect(
      new CatalogFoodManagementService(data).remove(1),
    ).rejects.toThrow(ConflictException);
    expect(
      (repositories.get(FoodVariants) as { createQueryBuilder: jest.Mock })
        .createQueryBuilder,
    ).not.toHaveBeenCalled();
  });
});
