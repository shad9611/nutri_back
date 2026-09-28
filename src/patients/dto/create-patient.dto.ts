import { Type } from 'class-transformer';
import {
  IsEmail,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
} from 'class-validator';
import { PatientGender, PatientStatus } from '../patient.enums';

export class CreatePatientDto {
  @IsString()
  @IsNotEmpty()
  @Length(2, 150)
  name!: string;

  @IsEmail()
  @Length(3, 254)
  email!: string;

  @IsString()
  @IsNotEmpty()
  @Length(5, 30)
  phone!: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(130)
  age!: number;

  @IsEnum(PatientGender)
  gender!: PatientGender;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(30)
  @Max(300)
  height?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  @Max(500)
  weight?: number | null;

  @IsOptional()
  @IsString()
  @Length(0, 500)
  objective?: string | null;

  @IsOptional()
  @IsString()
  @Length(0, 10000)
  medicalHistory?: string | null;

  @IsOptional()
  @IsString()
  @Length(0, 10000)
  allergies?: string | null;

  @IsOptional()
  @IsEnum(PatientStatus)
  status?: PatientStatus;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  activeDietPlan?: number;
}
