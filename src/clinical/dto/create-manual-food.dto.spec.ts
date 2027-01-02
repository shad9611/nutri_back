import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateManualFoodDto } from './create-manual-food.dto';

describe('CreateManualFoodDto', () => {
  const valid = {
    name: 'Avena',
    groupId: 1,
    energyKcal: 389,
    proteinG: 16.9,
    carbohydrateG: 66.3,
    fatG: 6.9,
  };

  it('accepts composition per 100 g', async () => {
    expect(
      await validate(plainToInstance(CreateManualFoodDto, valid)),
    ).toHaveLength(0);
  });

  it('rejects missing or negative nutrient values', async () => {
    const errors = await validate(
      plainToInstance(CreateManualFoodDto, {
        ...valid,
        proteinG: undefined,
        fatG: -1,
      }),
    );
    expect(errors.map((error) => error.property)).toEqual(
      expect.arrayContaining(['proteinG', 'fatG']),
    );
  });
});
