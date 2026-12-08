import { BadRequestException, Logger } from '@nestjs/common';
import { createHash } from 'crypto';
import { DataSource, EntityManager } from 'typeorm';

import { User } from '../users/user.entity';
import { PasswordResetToken } from './password-reset-token.entity';
import { PasswordResetService } from './password-reset.service';

describe('PasswordResetService', () => {
  let service: PasswordResetService;
  let userRepository: {
    findOne: jest.Mock<Promise<User | null>, [unknown]>;
    save: jest.Mock<Promise<User>, [User]>;
  };
  let tokenRepository: {
    create: jest.Mock<PasswordResetToken, [Partial<PasswordResetToken>]>;
    delete: jest.Mock<Promise<void>, [Partial<PasswordResetToken>]>;
    findOne: jest.Mock<Promise<PasswordResetToken | null>, [unknown]>;
    save: jest.Mock<Promise<PasswordResetToken>, [PasswordResetToken]>;
  };
  let transaction: jest.Mock<
    Promise<unknown>,
    [(manager: EntityManager) => Promise<unknown>]
  >;
  let mailService: {
    assertConfigured: jest.Mock<void, []>;
    sendPasswordResetLink: jest.Mock<Promise<void>, [string, string]>;
  };

  beforeEach(() => {
    userRepository = {
      findOne: jest.fn<Promise<User | null>, [unknown]>(),
      save: jest.fn<Promise<User>, [User]>(),
    };
    tokenRepository = {
      create: jest.fn((token: Partial<PasswordResetToken>) =>
        Object.assign(new PasswordResetToken(), token),
      ),
      delete: jest.fn<Promise<void>, [Partial<PasswordResetToken>]>(),
      findOne: jest.fn<Promise<PasswordResetToken | null>, [unknown]>(),
      save: jest.fn<Promise<PasswordResetToken>, [PasswordResetToken]>(),
    };
    const manager = {
      getRepository: jest.fn((entity: unknown) =>
        entity === PasswordResetToken ? tokenRepository : userRepository,
      ),
    };
    const fakeDataSource = {
      getRepository: jest.fn((entity: unknown) =>
        entity === User ? userRepository : tokenRepository,
      ),
      transaction: jest.fn(
        async (
          callback: (manager: EntityManager) => Promise<unknown>,
        ): Promise<unknown> => callback(manager as unknown as EntityManager),
      ),
    };
    transaction = fakeDataSource.transaction;
    mailService = {
      assertConfigured: jest.fn<void, []>(),
      sendPasswordResetLink: jest.fn<Promise<void>, [string, string]>(),
    };
    service = new PasswordResetService(
      fakeDataSource as unknown as DataSource,
      mailService,
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('returns the same request message when the user does not exist', async () => {
    userRepository.findOne.mockResolvedValue(null);

    const response = await service.request('missing@example.com');

    expect(response.message).toContain('Si el correo está registrado');
    expect(mailService.sendPasswordResetLink).not.toHaveBeenCalled();
  });

  it('stores only a hash and emails a one-time token link', async () => {
    const user = Object.assign(new User(), {
      id: 12,
      email: 'person@example.com',
      status: true,
      deletedAt: null,
    });
    userRepository.findOne.mockResolvedValue(user);
    tokenRepository.save.mockImplementation((resetToken) =>
      Promise.resolve(resetToken),
    );

    const response = await service.request('PERSON@example.com');
    const [email, rawToken] = mailService.sendPasswordResetLink.mock.calls[0];
    const savedToken = tokenRepository.save.mock.calls[0][0];

    expect(response.message).toContain('Si el correo está registrado');
    expect(email).toBe('person@example.com');
    expect(savedToken.tokenHash).toBe(
      createHash('sha256').update(rawToken).digest('hex'),
    );
    expect(savedToken.tokenHash).not.toBe(rawToken);
    expect(savedToken.expiresAt.getTime()).toBeGreaterThan(Date.now());
  });

  it('rejects an expired token', async () => {
    const expiredToken = Object.assign(new PasswordResetToken(), {
      id: 3,
      userId: 12,
      expiresAt: new Date(Date.now() - 1),
    });
    tokenRepository.findOne.mockResolvedValue(expiredToken);

    await expect(service.confirm('expired-token', 'newPass1')).rejects.toThrow(
      BadRequestException,
    );
    expect(tokenRepository.delete).toHaveBeenCalledWith({ id: 3 });
    expect(userRepository.save).not.toHaveBeenCalled();
  });

  it('consumes a token on success so it cannot be reused', async () => {
    const validToken = Object.assign(new PasswordResetToken(), {
      id: 3,
      userId: 12,
      expiresAt: new Date(Date.now() + 60_000),
    });
    tokenRepository.findOne
      .mockResolvedValueOnce(validToken)
      .mockResolvedValueOnce(null);
    const user = Object.assign(new User(), {
      id: 12,
      status: true,
      deletedAt: null,
      passwordHash: 'old-hash',
    });
    userRepository.findOne.mockResolvedValue(user);
    userRepository.save.mockImplementation((savedUser) =>
      Promise.resolve(savedUser),
    );

    await expect(
      service.confirm('valid-token', 'newPass1'),
    ).resolves.toBeUndefined();
    await expect(service.confirm('valid-token', 'newPass1')).rejects.toThrow(
      BadRequestException,
    );
    expect(tokenRepository.delete).toHaveBeenCalledWith({ userId: 12 });
    expect(userRepository.save).toHaveBeenCalledTimes(1);
  });

  it('rejects a password that does not satisfy the API rule', async () => {
    await expect(service.confirm('valid-token', 'short')).rejects.toThrow(
      BadRequestException,
    );
    expect(transaction).not.toHaveBeenCalled();
  });

  it('does not expose mail delivery failure in the response', async () => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const user = Object.assign(new User(), {
      id: 12,
      email: 'person@example.com',
      status: true,
      deletedAt: null,
    });
    userRepository.findOne.mockResolvedValue(user);
    mailService.sendPasswordResetLink.mockRejectedValue(
      new Error('SMTP unavailable'),
    );

    const response = await service.request('person@example.com');
    const deletionFilter = tokenRepository.delete.mock.calls[1][0];

    expect(response.message).toContain('Si el correo está registrado');
    expect(typeof deletionFilter.tokenHash).toBe('string');
  });
});
