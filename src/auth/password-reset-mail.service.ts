import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';

@Injectable()
export class PasswordResetMailService {
  private readonly transporter?: Transporter;
  private readonly from?: string;
  private readonly webAppUrl?: string;

  constructor(configService: ConfigService) {
    const host = configService.get<string>('email.smtpHost');
    this.from = configService.get<string>('email.smtpFrom');
    this.webAppUrl = configService.get<string>('email.webAppUrl');

    if (host) {
      const user = configService.get<string>('email.smtpUser');
      const password = configService.get<string>('email.smtpPassword');
      this.transporter = createTransport({
        host,
        port: configService.get<number>('email.smtpPort', 587),
        secure: configService.get<boolean>('email.smtpSecure', false),
        ...(user && password ? { auth: { user, pass: password } } : {}),
      });
    }
  }

  assertConfigured(): void {
    if (!this.transporter || !this.from || !this.webAppUrl) {
      throw new ServiceUnavailableException(
        'El envío de recuperación de contraseña no está configurado.',
      );
    }
  }

  async sendPasswordResetLink(email: string, token: string): Promise<void> {
    this.assertConfigured();

    const transporter = this.transporter;
    const from = this.from;
    const webAppUrl = this.webAppUrl;
    if (!transporter || !from || !webAppUrl) {
      throw new ServiceUnavailableException(
        'El envío de recuperación de contraseña no está configurado.',
      );
    }

    const link = new URL('/reset-password', webAppUrl);
    link.hash = new URLSearchParams({ token }).toString();

    await transporter.sendMail({
      from,
      to: email,
      subject: 'Restablece tu contraseña de NutriTrack',
      text: [
        'Recibimos una solicitud para restablecer tu contraseña.',
        'Abre el siguiente enlace para elegir una nueva contraseña:',
        link.toString(),
        'Este enlace vence en 15 minutos y solo puede usarse una vez.',
        'Si no solicitaste este cambio, ignora este mensaje.',
      ].join('\n\n'),
    });
  }
}
