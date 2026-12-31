import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ReplaceDietMealsDto } from './replace-diet-meals.dto';

const createMeal = (index: number) => ({
  name: `Meal ${index}`,
  mealTime: '08:00',
  items: [],
});

describe('ReplaceDietMealsDto', () => {
  it('accepts up to six meals, including draft meals without foods', async () => {
    const dto = plainToInstance(ReplaceDietMealsDto, {
      meals: Array.from({ length: 6 }, (_, index) => createMeal(index)),
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('rejects more than six meals', async () => {
    const dto = plainToInstance(ReplaceDietMealsDto, {
      meals: Array.from({ length: 7 }, (_, index) => createMeal(index)),
    });

    const errors = await validate(dto);
    expect(errors.some((error) => error.property === 'meals')).toBe(true);
  });

  it('rejects meal times that are not in 24-hour HH:mm format', async () => {
    const dto = plainToInstance(ReplaceDietMealsDto, {
      meals: [{ ...createMeal(1), mealTime: '25:90' }],
    });

    const errors = await validate(dto);
    expect(errors[0].children?.[0].children?.[0].property).toBe('mealTime');
  });
});
