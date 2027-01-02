import { SetMetadata } from '@nestjs/common';

export const REQUIRES_VERIFIED_LICENSE = 'requiresVerifiedLicense';
export const RequireVerifiedLicense = () =>
  SetMetadata(REQUIRES_VERIFIED_LICENSE, true);
