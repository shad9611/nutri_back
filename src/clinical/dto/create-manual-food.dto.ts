import { Type } from 'class-transformer';
import {
  IsInt,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateManualFoodDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(200)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsOptional()
  @IsIn(['ingredient', 'prepared'])
  foodType?: 'ingredient' | 'prepared';

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  specifications?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  preparationMethod?: string;

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  preparationInstructions?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  edibleState?: string;

  @IsOptional()
  @IsString()
  @Matches(/\S/)
  @MaxLength(150)
  portionName?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0.001)
  @Max(999999999.999)
  portionGrams?: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  groupId!: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(0)
  @Max(99999999.999999)
  energyKcal!: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(0)
  @Max(100)
  proteinG!: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(0)
  @Max(100)
  carbohydrateG!: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(0)
  @Max(100)
  fatG!: number;
}
