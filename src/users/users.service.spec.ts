import 'reflect-metadata';

import { BadRequestException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { PatientProfessionalAccess } from '../patients/patient-professional-access.entity';
import { StorageService } from '../storage/storage.service';
import { User } from './user.entity';
import { UserRole } from './user.enums';
import { UsersService } from './users.service';

describe('UsersService', () => {
  const user = {
    id: 7,
    name: 'Ada Nutri',
    email: 'ada@example.com',
    passwordHash: 'private-hash',
    role: UserRole.NUTRITIONIST,
    professionalLicense: null,
    professionalLicenseStatus: null,
    avatarKey: null,
    status: true,
  } as User;

  let service: UsersService;
  let findOne: jest.Mock;
  let upload: jest.Mock;
  let storageService: Pick<
    StorageService,
    'getSignedUrl' | 'upload' | 'delete'
  >;
  let usersRepository: Partial<Repository<User>>;

  beforeEach(() => {
    findOne = jest.fn().mockResolvedValue(user);
    upload = jest.fn().mockResolvedValue(undefined);
    storageService = {
      getSignedUrl: jest.fn().mockResolvedValue('https://storage/avatar'),
      upload,
      delete: jest.fn().mockResolvedValue(undefined),
    };
    usersRepository = {
      findOne,
      create: jest.fn((value) => value as User),
      save: jest.fn((value) => Promise.resolve(value as User)),
    };
    const accessRepository = {
      exist: jest.fn().mockResolvedValue(false),
    };
    service = new UsersService(
      usersRepository as Repository<User>,
      accessRepository as Repository<PatientProfessionalAccess>,
      storageService as StorageService,
    );
  });

  it('returns a public user response without persistence-only fields', async () => {
    const response = await service.toResponse(user);

    expect(response).toEqual({
      id: 7,
      name: 'Ada Nutri',
      email: 'ada@example.com',
      role: UserRole.NUTRITIONIST,
      professionalLicense: null,
      professionalLicenseStatus: null,
      status: true,
      avatarUrl: null,
    });
    expect(response).not.toHaveProperty('passwordHash');
    expect(response).not.toHaveProperty('avatarKey');
  });

  it('rejects an unsupported avatar MIME type before storage', async () => {
    await expect(
      service.updateAvatar(7, {
        mimetype: 'text/plain',
        size: 10,
        buffer: Buffer.from('not an image'),
      } as Express.Multer.File),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(upload).not.toHaveBeenCalled();
  });

  it('rejects an avatar whose bytes do not match its declared image MIME', async () => {
    await expect(
      service.updateAvatar(7, {
        mimetype: 'image/png',
        size: 10,
        buffer: Buffer.from('not a PNG'),
      } as Express.Multer.File),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(upload).not.toHaveBeenCalled();
  });

  it('rejects avatars larger than five megabytes', async () => {
    await expect(
      service.updateAvatar(7, {
        mimetype: 'image/png',
        size: 5 * 1024 * 1024 + 1,
        buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      } as Express.Multer.File),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(upload).not.toHaveBeenCalled();
  });
});
