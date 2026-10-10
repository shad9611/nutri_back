import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreateMealHistoryDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  patientId!: number;

  @IsString()
  @MaxLength(150)
  name!: string;

  @IsString()
  @MaxLength(20)
  mealTime!: string;

  @IsString()
  foods!: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  calories!: number;

  @IsOptional()
  @IsString()
  notes?: string | null;
}
