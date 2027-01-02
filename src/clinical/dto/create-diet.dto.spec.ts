import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateDietDto } from './create-diet.dto';

describe('CreateDietDto', () => {
  const data = { name: 'Plan', startDate: '2026-12-31', calories: 2000 };

  it('acepta borradores', async () => {
    await expect(
      validate(plainToInstance(CreateDietDto, { ...data, status: 'draft' })),
    ).resolves.toHaveLength(0);
  });

  it('rechaza estados desconocidos', async () => {
    const errors = await validate(
      plainToInstance(CreateDietDto, { ...data, status: 'unknown' }),
    );
    expect(errors.some((error) => error.property === 'status')).toBe(true);
  });
});
