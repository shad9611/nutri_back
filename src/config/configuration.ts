import { plainToInstance } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  Min,
  validateSync,
} from 'class-validator';

class EnvironmentVariables {
  @IsOptional()
  @IsIn(['development', 'test', 'production'])
  NODE_ENV: string = 'development';

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3001;

  @IsString()
  @IsNotEmpty()
  MYSQL_HOST!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(65535)
  MYSQL_PORT: number = 3306;

  @IsString()
  @IsNotEmpty()
  MYSQL_USER!: string;

  @IsOptional()
  @IsString()
  MYSQL_PASSWORD?: string;

  @IsString()
  @IsNotEmpty()
  MYSQL_DATABASE!: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  SMAE_API_URL: string = 'http://localhost:3000';

  @IsString()
  @IsNotEmpty()
  REDIS_HOST!: string;

  @IsOptional()
  @IsString()
  JWT_SECRET?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(65535)
  REDIS_PORT: number = 6379;

  @IsOptional()
  @IsString()
  REDIS_PASSWORD?: string;

  @IsOptional()
  @IsString()
  CORS_ORIGINS?: string;

  @IsOptional()
  @IsInt()
  @Min(1000)
  THROTTLE_TTL: number = 60000;

  @IsOptional()
  @IsInt()
  @Min(1)
  THROTTLE_LIMIT: number = 100;

  @IsOptional()
  @IsIn(['true', 'false'])
  STORAGE_ENABLED: string = 'true';

  @IsOptional()
  @IsString()
  SMTP_HOST?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(65535)
  SMTP_PORT: number = 587;

  @IsOptional()
  @IsIn(['true', 'false'])
  SMTP_SECURE: string = 'false';

  @IsOptional()
  @IsString()
  SMTP_USER?: string;

  @IsOptional()
  @IsString()
  SMTP_PASSWORD?: string;

  @IsOptional()
  @IsString()
  SMTP_FROM?: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  WEB_APP_URL?: string;
}

export function environmentFilePaths(
  environment = process.env.NODE_ENV ?? 'development',
): string[] {
  if (environment === 'test') {
    return ['.env.test.local', '.env.test'];
  }

  if (environment === 'production') {
    return ['.env.production.local', '.env.production'];
  }

  return ['.env.development.local', '.env.local', '.env.development', '.env'];
}

export function validateEnvironment(config: Record<string, unknown>) {
  const validated = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });

  // El entorno de pruebas no abre conexiones externas; estos valores solo
  // permiten construir el contenedor de Nest durante los tests.
  if (validated.NODE_ENV === 'test') {
    validated.MYSQL_HOST ??= '127.0.0.1';
    validated.MYSQL_USER ??= 'test';
    validated.MYSQL_DATABASE ??= 'test';
    validated.REDIS_HOST ??= '127.0.0.1';
    validated.STORAGE_ENABLED = 'false';
    validated.JWT_SECRET ??= 'test-only-secret';
  }
  const errors = validateSync(validated, { skipMissingProperties: false });

  const validationMessages = errors.flatMap((error) =>
    Object.values(error.constraints ?? {}),
  );

  if (validated.NODE_ENV !== 'test' && !validated.JWT_SECRET) {
    validationMessages.push('JWT_SECRET es requerido');
  }

  if (validated.NODE_ENV === 'production') {
    if (!validated.JWT_SECRET || validated.JWT_SECRET.length < 32) {
      validationMessages.push(
        'JWT_SECRET debe tener al menos 32 caracteres en producción',
      );
    }
    if (
      !validated.SMTP_HOST ||
      !validated.SMTP_FROM ||
      !validated.WEB_APP_URL
    ) {
      validationMessages.push(
        'SMTP_HOST, SMTP_FROM y WEB_APP_URL son requeridos en producción',
      );
    }
    if (!validated.CORS_ORIGINS) {
      validationMessages.push('CORS_ORIGINS es requerido en producción');
    }
  }

  if (
    (validated.SMTP_USER && !validated.SMTP_PASSWORD) ||
    (validated.SMTP_PASSWORD && !validated.SMTP_USER)
  ) {
    validationMessages.push(
      'SMTP_USER y SMTP_PASSWORD deben configurarse juntos',
    );
  }

  if (validationMessages.length > 0) {
    throw new Error(
      `Variables de entorno inválidas: ${validationMessages.join(', ')}`,
    );
  }

  return validated;
}

export const configuration = () => ({
  app: {
    environment: process.env.NODE_ENV ?? 'development',
    port: Number(process.env.PORT ?? 3001),
    corsOrigins: process.env.CORS_ORIGINS
      ? process.env.CORS_ORIGINS.split(',').map((origin) => origin.trim())
      : undefined,
  },
  database: {
    host: process.env.MYSQL_HOST,
    port: Number(process.env.MYSQL_PORT ?? 3306),
    username: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    name: process.env.MYSQL_DATABASE,
  },
  smae: {
    apiUrl: process.env.SMAE_API_URL ?? 'http://localhost:3000',
  },
  redis: {
    host: process.env.REDIS_HOST,
    port: Number(process.env.REDIS_PORT ?? 6379),
    password: process.env.REDIS_PASSWORD,
  },
  storage: {
    enabled: process.env.STORAGE_ENABLED !== 'false',
    endpoint: process.env.STORAGE_ENDPOINT || 'http://localhost:8333',
    accessKey: process.env.STORAGE_ACCESS_KEY || 'admin',
    secretKey: process.env.STORAGE_SECRET_KEY || 'admin',
    bucket: process.env.STORAGE_BUCKET || 'nutri-track',
    region: process.env.STORAGE_REGION || 'us-east-1',
  },
  throttle: {
    ttl: Number(process.env.THROTTLE_TTL ?? 60000),
    limit: Number(process.env.THROTTLE_LIMIT ?? 100),
  },
  email: {
    smtpHost: process.env.SMTP_HOST,
    smtpPort: Number(process.env.SMTP_PORT ?? 587),
    smtpSecure: process.env.SMTP_SECURE === 'true',
    smtpUser: process.env.SMTP_USER,
    smtpPassword: process.env.SMTP_PASSWORD,
    smtpFrom: process.env.SMTP_FROM,
    webAppUrl: process.env.WEB_APP_URL,
  },
  auth: {
    jwtSecret: process.env.JWT_SECRET,
  },
});
