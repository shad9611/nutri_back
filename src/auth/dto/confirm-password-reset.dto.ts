import { IsString, Length, MinLength } from 'class-validator';

export class ConfirmPasswordResetDto {
  @IsString()
  @Length(43, 43)
  token!: string;

  @IsString()
  @MinLength(6)
  newPassword!: string;
}
