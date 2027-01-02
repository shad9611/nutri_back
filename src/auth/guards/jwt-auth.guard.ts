import {
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { UserRole, ProfessionalLicenseStatus } from '../../users/user.enums';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { REQUIRES_VERIFIED_LICENSE } from '../decorators/verified-license.decorator';

interface AuthenticatedUser {
  role: UserRole;
  professionalLicenseStatus: ProfessionalLicenseStatus | null;
}

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(
      IS_PUBLIC_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (isPublic) return true;

    const authenticated = await super.canActivate(context);
    if (!authenticated) return false;

    const request = context
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser }>();
    const user = request.user;
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (requiredRoles?.length && (!user || !requiredRoles.includes(user.role))) {
      throw new ForbiddenException('No tienes permisos para realizar esta operación');
    }

    const requiresVerifiedLicense = this.reflector.getAllAndOverride<boolean>(
      REQUIRES_VERIFIED_LICENSE,
      [context.getHandler(), context.getClass()],
    );
    if (
      requiresVerifiedLicense &&
      user?.role === UserRole.NUTRITIONIST &&
      user.professionalLicenseStatus !== ProfessionalLicenseStatus.VERIFIED
    ) {
      throw new ForbiddenException(
        'La cédula profesional debe estar verificada para acceder a la plataforma',
      );
    }

    return true;
  }
}
