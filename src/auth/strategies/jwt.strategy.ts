import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { UsersService } from '../../users/users.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    configService: ConfigService,
    private readonly usersService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(payload: { sub: number; email: string; role: string }) {
    const user = await this.usersService.findById(payload.sub);

     if (!user || !user.status) {
      throw new UnauthorizedException('Sesión inválida');
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      professionalLicense: user.professionalLicense,
      professionalLicenseStatus: user.professionalLicenseStatus,
      phone: user.phone,
      specialty: user.specialty,
      status: user.status,
    };
  }
}
