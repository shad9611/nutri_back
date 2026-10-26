import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class CreateFoodVariantDto {
  @IsString()
  @MaxLength(100)
  @Matches(/\S/)
  code!: string;

  @IsString()
  @MaxLength(200)
  @Matches(/\S/)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  preparation?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  edibleState?: string | null;
}

export class UpdateFoodVariantDto extends PartialType(CreateFoodVariantDto) {}

export class FoodNutrientInputDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  nutrientId!: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(0)
  @Max(99999999.999999)
  amount!: number;
}

export class ReplaceFoodNutrientsDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  sourceId!: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(0.000001)
  @Max(999999.999999)
  basisQuantity!: number;

  @IsString()
  @MaxLength(20)
  @IsIn(['g', 'kg', 'mg'])
  basisUnit!: string;

  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => FoodNutrientInputDto)
  nutrients!: FoodNutrientInputDto[];
}

export class FoodPortionInputDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  id?: number;

  @IsString()
  @MaxLength(100)
  @Matches(/\S/)
  code!: string;

  @IsString()
  @MaxLength(150)
  @Matches(/\S/)
  name!: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0.001)
  quantity!: number;

  @IsString()
  @MaxLength(30)
  @Matches(/\S/)
  unit!: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0.001)
  @Max(999999999.999)
  gramsEquivalent!: number;

  @IsBoolean()
  isDefault!: boolean;
}

export class ReplaceFoodPortionsDto {
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => FoodPortionInputDto)
  portions!: FoodPortionInputDto[];
}
