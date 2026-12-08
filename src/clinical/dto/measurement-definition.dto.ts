import { PartialType } from '@nestjs/mapped-types';
import { IsBoolean, IsIn, IsOptional, IsString, Length } from 'class-validator';

export class CreateMeasurementDefinitionDto {
  @IsString()
  @Length(1, 80)
  code!: string;

  @IsString()
  @Length(1, 150)
  name!: string;

  @IsString()
  @Length(1, 30)
  unit!: string;

  @IsBoolean()
  requiredForCalculation!: boolean;

  @IsOptional()
  @IsString()
  @Length(1, 100)
  formulaKey?: string | null;
}

export class UpdateMeasurementDefinitionDto extends PartialType(
  CreateMeasurementDefinitionDto,
) {
  @IsOptional()
  @IsIn(['active', 'inactive'])
  status?: 'active' | 'inactive';
}
