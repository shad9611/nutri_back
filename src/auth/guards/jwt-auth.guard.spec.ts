import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtAuthGuard } from './jwt-auth.guard';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { REQUIRES_VERIFIED_LICENSE } from '../decorators/verified-license.decorator';
import { ProfessionalLicenseStatus, UserRole } from '../../users/user.enums';

describe('JwtAuthGuard', () => {
  const passportGuardPrototype = Object.getPrototypeOf(JwtAuthGuard.prototype);
  let passportCanActivate: jest.SpyInstance;
  let reflector: { getAllAndOverride: jest.Mock };
  let metadata: Map<string, unknown>;
  let request: any;
  let context: any;
  let guard: JwtAuthGuard;

  beforeEach(() => {
    passportCanActivate = jest
      .spyOn(passportGuardPrototype, 'canActivate')
      .mockResolvedValue(true);
    metadata = new Map();
    reflector = {
      getAllAndOverride: jest.fn((key: string) => metadata.get(key)),
    };
    request = {
      user: {
        id: 5,
        role: UserRole.NUTRITIONIST,
        professionalLicenseStatus: ProfessionalLicenseStatus.VERIFIED,
      },
    };
    context = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({ getRequest: () => request }),
    };
    guard = new JwtAuthGuard(reflector as unknown as Reflector);
  });

  afterEach(() => {
    passportCanActivate.mockRestore();
  });

  it('allows explicitly public endpoints without requiring a token', async () => {
    metadata.set(IS_PUBLIC_KEY, true);

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(passportCanActivate).not.toHaveBeenCalled();
  });

  it('blocks pending nutritionists from clinical endpoints', async () => {
    metadata.set(REQUIRES_VERIFIED_LICENSE, true);
    request.user.professionalLicenseStatus = ProfessionalLicenseStatus.PENDING;

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('enforces explicit route roles', async () => {
    metadata.set(ROLES_KEY, [UserRole.ADMIN]);

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
});
