import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';

export class ImportSmaeFoodDto {
  @IsUUID() editionId!: string;
  @IsUUID() foodId!: string;
  @IsUUID() portionId!: string;

  @IsString() @Matches(/\S/) @MaxLength(200) name!: string;
  @IsOptional() @IsUUID() groupId?: string;
  @IsOptional() @IsUUID() subgroupId?: string;
  @Type(() => Number) @IsInt() @Min(1) localGroupId!: number;
}
