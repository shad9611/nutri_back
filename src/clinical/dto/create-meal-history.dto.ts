import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsDateString,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

class MealHistoryFoodInputDto {
  @IsUUID()
  catalogFoodId!: string;

  @IsUUID()
  catalogEditionId!: string;

  @IsOptional()
  @IsUUID()
  catalogPortionId?: string | null;

  @IsString()
  @MaxLength(240)
  foodNameSnapshot!: string;

  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0.001)
  quantity!: number;

  @IsString()
  @MaxLength(50)
  unitSnapshot!: string;
}

export class CreateMealHistoryDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  patientId!: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  prescribedDietMealId?: number | null;

  @IsOptional()
  @IsDateString()
  consumedAt?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  mealTime?: string;

  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => MealHistoryFoodInputDto)
  foodItems?: MealHistoryFoodInputDto[];

  @IsOptional()
  @IsString()
  foods?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  calories?: number;

  @IsOptional()
  @IsString()
  notes?: string | null;
}
