import { Type } from 'class-transformer';
import {
  IsInt,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class PlanDietMealItemDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  foodVariantId!: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0.001)
  @Max(999999999.999)
  quantity!: number;

  @IsIn(['g', 'portion', 'exchange'])
  unit!: 'g' | 'portion' | 'exchange';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  foodPortionId?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  exchangeItemId?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  nutritionSourceId?: number;

  @IsOptional()
  @IsString()
  notes?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(65535)
  sortOrder?: number;
}

export class UpdateDietMealItemDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  foodVariantId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0.001)
  @Max(999999999.999)
  quantity?: number;

  @IsOptional()
  @IsIn(['g', 'portion', 'exchange'])
  unit?: 'g' | 'portion' | 'exchange';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  foodPortionId?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  exchangeItemId?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  nutritionSourceId?: number;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(65535)
  sortOrder?: number;
}

export class UpsertDietNutritionTargetDto {
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9999999999.99)
  energyKcal!: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  proteinPercentage!: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  carbohydratePercentage!: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  fatPercentage!: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  @Max(999999999.999)
  proteinGramsTarget!: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  @Max(999999999.999)
  carbohydrateGramsTarget!: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  @Max(999999999.999)
  fatGramsTarget!: number;

  @IsString()
  @MaxLength(100)
  calculationMethod!: string;
}
