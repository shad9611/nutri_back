import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreateDietMealDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  dietId!: number;

  @IsString()
  @MaxLength(20)
  mealTime!: string;

  @IsString()
  @MaxLength(150)
  name!: string;

  @IsString()
  foods!: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  calories!: number;

  @IsOptional()
  @IsString()
  notes?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  displayOrder?: number;
}
