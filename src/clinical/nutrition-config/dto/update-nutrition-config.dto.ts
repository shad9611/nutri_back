import { IsIn, IsNumber, Max, Min } from 'class-validator';

export class UpdateNutritionConfigDto {
  @IsNumber()
  @Min(0)
  @Max(100)
  proteinPercentage!: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  carbohydratePercentage!: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  fatPercentage!: number;

  @IsNumber()
  @Min(0.01)
  waterMlPerKg!: number;

  @IsNumber()
  @Min(0.01)
  fiberGramsPer1000Kcal!: number;

  @IsIn(['fixed', 'percentage'])
  energyAdjustmentType!: 'fixed' | 'percentage';

  @IsNumber()
  energyAdjustmentValue!: number;
}
