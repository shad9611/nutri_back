import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { ProfessionalLicenseStatus } from '../../users/user.enums';

export class ReviewProfessionalLicenseDto {
  @IsIn([ProfessionalLicenseStatus.VERIFIED, ProfessionalLicenseStatus.REJECTED])
  status!: ProfessionalLicenseStatus.VERIFIED | ProfessionalLicenseStatus.REJECTED;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string | null;
}
