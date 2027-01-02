import {
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { UserRole, ProfessionalLicenseStatus } from '../../users/user.enums';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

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

    if (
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
