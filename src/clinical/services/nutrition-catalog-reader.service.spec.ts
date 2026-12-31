import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import {
  Foods,
  FoodGroups,
  FoodPortions,
  FoodVariants,
} from '../entities/nutrition-catalog.entity';
import { NutritionCatalogReaderService } from './nutrition-catalog-reader.service';

describe('NutritionCatalogReaderService', () => {
  const builder = {
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    innerJoin: jest.fn().mockReturnThis(),
    distinct: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    addOrderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
  };
  const foods = {
    createQueryBuilder: jest.fn(() => builder),
    findOne: jest.fn(),
    query: jest.fn(),
  };
  const groups = { findOne: jest.fn(), find: jest.fn() };
  const variants = { find: jest.fn() };
  const portions = { find: jest.fn() };
  const service = new NutritionCatalogReaderService(
    foods as unknown as Repository<Foods>,
    groups as unknown as Repository<FoodGroups>,
    variants as unknown as Repository<FoodVariants>,
    portions as unknown as Repository<FoodPortions>,
  );

  beforeEach(() => jest.clearAllMocks());

  it('aplica búsqueda y paginación', async () => {
    await expect(
      service.listFoods({ page: 2, limit: 10, search: ' arroz ' }),
    ).resolves.toEqual({ items: [], total: 0, page: 2, limit: 10 });
    expect(builder.andWhere).toHaveBeenCalledWith(expect.any(String), {
      search: '%arroz%',
    });
    expect(builder.skip).toHaveBeenCalledWith(10);
    expect(builder.take).toHaveBeenCalledWith(10);
  });

  it('rechaza grupos inexistentes', async () => {
    groups.findOne.mockResolvedValue(null);
    await expect(
      service.listFoods({ page: 1, limit: 10, groupId: 99 }),
    ).rejects.toThrow(NotFoundException);
  });

  it('agrupa composición y porciones por variante', async () => {
    foods.findOne.mockResolvedValue({ id: 1, name: 'Arroz' });
    foods.query
      .mockResolvedValueOnce([{ id: 3, name: 'Cereales' }])
      .mockResolvedValueOnce([
        { foodVariantId: 7, nutrientCode: 'energy_kcal', amount: '80' },
      ]);
    variants.find.mockResolvedValue([
      { id: 7, name: 'Cocido' },
      { id: 8, name: 'Crudo' },
    ]);
    portions.find.mockResolvedValue([{ id: 5, foodVariantId: 7 }]);
    await expect(service.getFoodDetails(1)).resolves.toMatchObject({
      id: 1,
      groups: [{ id: 3, name: 'Cereales' }],
      variants: [
        {
          id: 7,
          nutrients: [{ nutrientCode: 'energy_kcal' }],
          portions: [{ id: 5 }],
        },
        { id: 8, nutrients: [], portions: [] },
      ],
    });
  });

  it('rechaza detalles de alimentos inexistentes', async () => {
    foods.findOne.mockResolvedValue(null);
    await expect(service.getFoodDetails(99)).rejects.toThrow(NotFoundException);
  });

  it('devuelve porciones vacías cuando no hay variantes', async () => {
    foods.findOne.mockResolvedValue({ id: 1 });
    variants.find.mockResolvedValue([]);
    await expect(service.listPortions(1)).resolves.toEqual([]);
    expect(portions.find).not.toHaveBeenCalled();
  });
});
