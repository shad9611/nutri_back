import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
  ValidateIf,
} from 'class-validator';

import { UserRole } from '../../users/user.enums';

export class RegisterDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(6)
  password!: string;

  @IsEnum(UserRole)
  role!: UserRole;

  // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
  @ValidateIf((object) => object.role === UserRole.NUTRITIONIST)
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  professionalLicense?: string;
}
