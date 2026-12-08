import 'reflect-metadata';

import { environmentFilePaths, validateEnvironment } from './configuration';

describe('configuration', () => {
  it('loads only test environment files for tests', () => {
    expect(environmentFilePaths('test')).toEqual([
      '.env.test.local',
      '.env.test',
    ]);
  });

  it('loads only production environment files in production', () => {
    expect(environmentFilePaths('production')).toEqual([
      '.env.production.local',
      '.env.production',
    ]);
  });

  it('provides isolated local values for tests without external services', () => {
    const config = validateEnvironment({ NODE_ENV: 'test' });

    expect(config.MYSQL_HOST).toBe('127.0.0.1');
    expect(config.MYSQL_USER).toBe('test');
    expect(config.MYSQL_DATABASE).toBe('test');
    expect(config.REDIS_HOST).toBe('127.0.0.1');
    expect(config.STORAGE_ENABLED).toBe('false');
  });

  it('requires mail and CORS configuration in production', () => {
    expect(() =>
      validateEnvironment({
        NODE_ENV: 'production',
        MYSQL_HOST: 'db',
        MYSQL_USER: 'nutritrack',
        MYSQL_DATABASE: 'nutritrack',
        REDIS_HOST: 'redis',
      }),
    ).toThrow(
      'SMTP_HOST, SMTP_FROM y WEB_APP_URL son requeridos en producción',
    );
  });

  it('requires a sufficiently long JWT secret in production', () => {
    expect(() =>
      validateEnvironment({
        NODE_ENV: 'production',
        MYSQL_HOST: 'db',
        MYSQL_USER: 'nutritrack',
        MYSQL_DATABASE: 'nutritrack',
        REDIS_HOST: 'redis',
        JWT_SECRET: 'too-short',
        SMTP_HOST: 'smtp.example.com',
        SMTP_FROM: 'NutriTrack <no-reply@example.com>',
        WEB_APP_URL: 'https://app.example.com',
        CORS_ORIGINS: 'https://app.example.com',
      }),
    ).toThrow('JWT_SECRET debe tener al menos 32 caracteres en producción');
  });
});
