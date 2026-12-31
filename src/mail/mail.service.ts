import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { type Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter | null;
  private readonly from: string;
  private readonly enabled: boolean;

  constructor(private readonly configService: ConfigService) {
    const user = this.configService.get<string>('mail.user')?.trim();
    const pass = this.configService.get<string>('mail.pass')?.trim();
    const host =
      this.configService.get<string>('mail.host')?.trim() || 'smtp.gmail.com';
    const port = this.configService.get<number>('mail.port') ?? 465;
    const secure = this.configService.get<boolean>('mail.secure') ?? port === 465;

    this.from =
      this.configService.get<string>('mail.from')?.trim() ||
      (user ? `NutriTrack <${user}>` : 'NutriTrack <no-reply@nutritrack.local>');

    if (user && pass) {
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure,
        auth: {
          user,
          pass,
        },
      });
      this.enabled = true;
    } else {
      this.transporter = null;
      this.enabled = false;
      this.logger.warn(
        'SMTP no configurado (SMTP_USER / SMTP_PASS vacíos); el envío de correos está deshabilitado.',
      );
    }
  }

  isEnabled(): boolean {
    return this.enabled && this.transporter !== null;
  }

  async sendPasswordResetCode(to: string, code: string): Promise<boolean> {
    if (!this.transporter) {
      return false;
    }

    await this.transporter.sendMail({
      from: this.from,
      to,
      subject: 'Código de recuperación de contraseña — NutriTrack',
      text: [
        'Hola,',
        '',
        `Tu código de verificación para restablecer tu contraseña es: ${code}`,
        '',
        'Este código expirará en 10 minutos.',
        'Si no solicitaste este cambio, puedes ignorar este correo.',
      ].join('\n'),
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
          <h2 style="margin: 0 0 12px; color: #111827;">Restablecer contraseña</h2>
          <p style="margin: 0 0 16px; color: #4b5563;">Usa el siguiente código para restablecer tu contraseña en NutriTrack:</p>
          <div style="background: #f3f4f6; border-radius: 8px; padding: 16px; text-align: center; font-size: 28px; font-weight: 700; letter-spacing: 6px; color: #111827;">
            ${code}
          </div>
          <p style="margin: 16px 0 0; font-size: 13px; color: #6b7280;">Este código expirará en 10 minutos. Si no solicitaste este cambio, puedes ignorar este correo.</p>
        </div>
      `,
    });

    return true;
  }
}
