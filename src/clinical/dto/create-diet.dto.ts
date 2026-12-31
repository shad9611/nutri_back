import { Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateDietDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  patientId?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  templateId?: number | null;

  @IsString()
  @MaxLength(150)
  name!: string;

  @IsDateString()
  startDate!: string;

  @IsOptional()
  @IsDateString()
  endDate?: string | null;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  calories!: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  objective?: string | null;

  @IsOptional()
  @IsString()
  notes?: string | null;

  @IsOptional()
  @IsIn(['draft', 'active', 'completed'])
  status?: 'draft' | 'active' | 'completed';
}
