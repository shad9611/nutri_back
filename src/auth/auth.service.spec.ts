import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';

import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { User } from '../users/user.entity';
import { UserRole } from '../users/user.enums';
import { UsersService } from '../users/users.service';
import { StorageService } from '../storage/storage.service';
import { RedisService } from '../redis/redis.service';
import { MailService } from '../mail/mail.service';

describe('AuthService.register', () => {
  const createdUser = {
    id: 1,
    name: 'Test User',
    email: 'test@example.com',
    role: UserRole.CLIENT,
    professionalLicense: null,
    professionalLicenseStatus: null,
    status: true,
    avatarKey: null,
  } as User;

  const usersService = {
    findByEmail: jest.fn(),
    create: jest.fn(),
  };

  const jwtService = {
    signAsync: jest.fn(),
  };

  const storageService = {
    getSignedUrl: jest.fn(),
  };

  const redisService = {
    getClient: jest.fn(),
  };

  const configService = {
    get: jest.fn().mockReturnValue('test'),
  };

  const mailService = {
    isEnabled: jest.fn().mockReturnValue(false),
    sendPasswordResetCode: jest.fn(),
  };

  let authService: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    usersService.findByEmail.mockResolvedValue(null);
    usersService.create.mockResolvedValue(createdUser);
    jwtService.signAsync.mockResolvedValue('signed-token');

    authService = new AuthService(
      usersService as unknown as UsersService,
      jwtService as unknown as JwtService,
      storageService as unknown as StorageService,
      redisService as unknown as RedisService,
      configService as unknown as ConfigService,
      mailService as unknown as MailService,
    );
  });

  it('assigns CLIENT on the server even if an internal caller supplies another role', async () => {
    const input = {
      name: ' Test User ',
      email: ' TEST@example.com ',
      password: 'secure-password',
      role: UserRole.ADMIN,
    } as RegisterDto;

    await authService.register(input);

    expect(usersService.create).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Test User',
        email: 'test@example.com',
        role: UserRole.CLIENT,
        professionalLicense: null,
      }),
    );
    expect(usersService.create).not.toHaveBeenCalledWith(
      expect.objectContaining({ role: UserRole.ADMIN }),
    );
  });

  it('hashes the password before persisting the account', async () => {
    const password = 'secure-password';

    await authService.register({
      name: 'Test User',
      email: 'test@example.com',
      password,
    });

    const createdUserData = usersService.create.mock.calls[0][0];

    expect(createdUserData.passwordHash).toEqual(expect.any(String));
    expect(createdUserData.passwordHash).not.toBe(password);

    await expect(
      argon2.verify(createdUserData.passwordHash, password),
    ).resolves.toBe(true);
  });
});
