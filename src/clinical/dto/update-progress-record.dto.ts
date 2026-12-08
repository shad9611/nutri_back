import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsDateString,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

class ProgressMeasurementUpdateDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  measurementDefinitionId!: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0)
  value!: number;
}

export class UpdateProgressRecordDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  patientId?: number;

  @IsOptional()
  @IsDateString()
  recordDate?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  weight?: number;

  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => ProgressMeasurementUpdateDto)
  measurements?: ProgressMeasurementUpdateDto[];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  caloriesConsumed?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  caloriesTarget?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  satisfactionLevel?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(10000)
  notes?: string | null;
}
