import { PartialType } from '@nestjs/mapped-types';
import { CreateManualFoodDto } from './create-manual-food.dto';
import { IsBoolean, IsOptional } from 'class-validator';

export class UpdateCatalogFoodDto extends PartialType(CreateManualFoodDto) {
  @IsOptional()
  @IsBoolean()
  removePortion?: boolean;
}
