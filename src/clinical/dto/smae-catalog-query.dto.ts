import { Type } from 'class-transformer';
import {
  IsInt,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class SmaeFoodSearchDto {
  @IsUUID()
  editionId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(240)
  q?: string;

  @IsOptional()
  @IsUUID()
  sectionId?: string;

  @IsOptional()
  @IsUUID()
  groupId?: string;

  @IsOptional()
  @IsUUID()
  subgroupId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize = 20;
}

export class SmaeEditionQueryDto {
  @IsUUID()
  editionId!: string;
}

export class SmaeFoodNutritionalDataQueryDto {
  @IsOptional()
  @IsUUID()
  portionId?: string;
}

export class SmaeGroupQueryDto {
  @IsUUID()
  groupId!: string;
}

export class SmaeSectionQueryDto extends SmaeEditionQueryDto {
  @IsOptional()
  @IsUUID()
  groupId?: string;

  @IsOptional()
  @IsUUID()
  subgroupId?: string;
}

export class SmaePreparedFoodSearchDto extends SmaeFoodSearchDto {
  @IsOptional()
  @IsIn(['dish', 'fast_food'])
  type?: 'dish' | 'fast_food';

  @IsOptional()
  @IsUUID()
  brandId?: string;
}
