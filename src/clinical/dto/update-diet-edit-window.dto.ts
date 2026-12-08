import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

export class UpdateDietEditWindowDto {
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(365)
  dietEditWindowDays!: number;
}
