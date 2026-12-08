import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'crypto';
import { DataSource, IsNull } from 'typeorm';

import { User } from '../users/user.entity';
import { PasswordResetToken } from './password-reset-token.entity';
import { PasswordResetMailService } from './password-reset-mail.service';

const RESET_TOKEN_TTL_MS = 15 * 60 * 1000;
const GENERIC_REQUEST_MESSAGE =
  'Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.';

@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly mailService: PasswordResetMailService,
  ) {}

  async request(email: string): Promise<{ message: string }> {
    this.mailService.assertConfigured();

    const user = await this.dataSource.getRepository(User).findOne({
      where: {
        email: email.trim().toLowerCase(),
        status: true,
        deletedAt: IsNull(),
      },
    });

    if (!user) {
      return { message: GENERIC_REQUEST_MESSAGE };
    }

    const token = randomBytes(32).toString('base64url');
    const tokenHash = this.hashToken(token);
    const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);

    await this.dataSource.transaction(async (manager) => {
      const tokens = manager.getRepository(PasswordResetToken);
      await tokens.delete({ userId: user.id });
      await tokens.save(
        tokens.create({ userId: user.id, tokenHash, expiresAt }),
      );
    });

    try {
      await this.mailService.sendPasswordResetLink(user.email, token);
    } catch (error) {
      this.logger.error(
        'Password reset email delivery failed',
        error instanceof Error ? error.stack : undefined,
      );
      try {
        await this.dataSource
          .getRepository(PasswordResetToken)
          .delete({ tokenHash });
      } catch (cleanupError) {
        this.logger.error(
          'Failed to remove undelivered password reset token',
          cleanupError instanceof Error ? cleanupError.stack : undefined,
        );
      }
    }

    return { message: GENERIC_REQUEST_MESSAGE };
  }

  async confirm(token: string, newPassword: string): Promise<void> {
    if (newPassword.length < 6) {
      throw new BadRequestException(
        'La contraseña debe tener al menos 6 caracteres.',
      );
    }

    const tokenHash = this.hashToken(token);
    const now = new Date();

    await this.dataSource.transaction(async (manager) => {
      const tokenRepository = manager.getRepository(PasswordResetToken);
      const resetToken = await tokenRepository.findOne({
        where: { tokenHash },
        lock: { mode: 'pessimistic_write' },
      });

      if (!resetToken || resetToken.expiresAt <= now) {
        if (resetToken) {
          await tokenRepository.delete({ id: resetToken.id });
        }
        throw new BadRequestException(
          'El enlace de recuperación no es válido o ha expirado.',
        );
      }

      const userRepository = manager.getRepository(User);
      const user = await userRepository.findOne({
        where: {
          id: resetToken.userId,
          status: true,
          deletedAt: IsNull(),
        },
        lock: { mode: 'pessimistic_write' },
      });

      if (!user) {
        await tokenRepository.delete({ userId: resetToken.userId });
        throw new BadRequestException(
          'El enlace de recuperación no es válido o ha expirado.',
        );
      }

      user.passwordHash = await argon2.hash(newPassword);
      await userRepository.save(user);
      await tokenRepository.delete({ userId: user.id });
    });
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
