import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Length,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterNutritionistDto {
  @IsString()
  @IsNotEmpty()
  @Length(2, 150)
  name!: string;

  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsString()
  @IsNotEmpty()
  @Length(3, 50)
  professionalLicense!: string;

  @IsString()
  @IsNotEmpty()
  @Length(5, 30)
  phone!: string;

  @IsString()
  @IsNotEmpty()
  @Length(2, 120)
  specialty!: string;
}
