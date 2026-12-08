import { ProfessionalLicenseStatus, UserRole } from '../user.enums';

export interface UserResponseDto {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  professionalLicense: string | null;
  professionalLicenseStatus: ProfessionalLicenseStatus | null;
  status: boolean;
  avatarUrl: string | null;
}
