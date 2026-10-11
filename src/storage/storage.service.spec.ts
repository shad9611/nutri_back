import { ConfigService } from '@nestjs/config';
import { ServiceUnavailableException } from '@nestjs/common';
import { StorageService } from './storage.service';

describe('StorageService', () => {
  let service: StorageService;

  beforeEach(() => {
    const configService = new ConfigService({
      storage: {
        enabled: false,
        endpoint: 'http://localhost:8333',
        accessKey: 'test',
        secretKey: 'test',
        bucket: 'test',
        region: 'us-east-1',
      },
    });

    service = new StorageService(configService);
  });

  it('does not connect during startup when storage is disabled', async () => {
    await expect(service.onModuleInit()).resolves.toBeUndefined();
  });

  it('does not create avatar URLs when storage is disabled', async () => {
    await expect(service.getSignedUrl('avatars/test.png')).resolves.toBeNull();
  });

  it('rejects avatar uploads when storage is disabled', async () => {
    await expect(
      service.upload('avatars/test.png', Buffer.from('test'), 'image/png'),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('allows account cleanup when storage is disabled', async () => {
    await expect(service.delete('avatars/test.png')).resolves.toBeUndefined();
  });
});
