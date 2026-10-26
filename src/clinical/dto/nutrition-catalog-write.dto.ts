import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateFoodGroupDto {
  @IsString()
  @MaxLength(100)
  @Matches(/\S/)
  code!: string;

  @IsString()
  @MaxLength(150)
  @Matches(/\S/)
  name!: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  parentId?: number | null;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(65535)
  sortOrder?: number;
}

export class UpdateFoodGroupDto extends PartialType(CreateFoodGroupDto) {}

export class CreateFoodDto {
  @IsString()
  @MaxLength(90)
  @Matches(/\S/)
  code!: string;

  @IsString()
  @MaxLength(200)
  @Matches(/\S/)
  name!: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  defaultUnit?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  variantName?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  groupIds?: number[];
}

export class UpdateFoodDto extends PartialType(CreateFoodDto) {}
