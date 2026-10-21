import { IsIn, IsOptional } from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';
import { CreateDietDto } from './create-diet.dto';

export class UpdateDietDto extends PartialType(CreateDietDto) {
  @IsOptional()
  @IsIn(['active', 'completed'])
  status?: 'active' | 'completed';
}
