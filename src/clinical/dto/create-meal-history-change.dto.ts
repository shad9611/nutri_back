import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateMealHistoryChangeDto {
  @IsString()
  @MaxLength(500)
  reason!: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  modifiedBy?: string | null;
}
