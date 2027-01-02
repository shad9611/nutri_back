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
  ValidateIf,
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
  @IsString()
  MYSQL_SERVER_PUBLIC_KEY_PATH?: string;

  @IsString()
  @IsNotEmpty()
  REDIS_HOST!: string;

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
  SMTP_PORT?: number;

  @IsOptional()
  @IsIn(['true', 'false'])
  SMTP_SECURE?: string;

  @IsOptional()
  @IsString()
  SMTP_USER?: string;

  @IsOptional()
  @IsString()
  SMTP_PASS?: string;

  @IsOptional()
  @IsString()
  SMTP_FROM?: string;

  @ValidateIf((_variables, value) => value !== undefined && value !== '')
  @IsUrl({ protocols: ['http', 'https'], require_tld: false })
  SMAE_API_URL?: string;
}

export function validateEnvironment(config: Record<string, unknown>) {
  const validated = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });

  // El entorno de pruebas no abre conexiones externas; estos valores solo
  // permiten construir el contenedor de Nest durante los tests.
  if (validated.NODE_ENV === 'test') {
    validated.MYSQL_USER ??= 'test';
    validated.MYSQL_DATABASE ??= 'test';
  }
  const errors = validateSync(validated, { skipMissingProperties: false });

  if (errors.length > 0) {
    throw new Error(
      `Variables de entorno inválidas: ${errors
        .flatMap((error) => Object.values(error.constraints ?? {}))
        .join(', ')}`,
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
    serverPublicKeyPath: process.env.MYSQL_SERVER_PUBLIC_KEY_PATH,
  },
  smae: {
    apiUrl: process.env.SMAE_API_URL,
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
  mail: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT ?? 465),
    secure:
      process.env.SMTP_SECURE !== undefined
        ? process.env.SMTP_SECURE === 'true'
        : Number(process.env.SMTP_PORT ?? 465) === 465,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.SMTP_FROM,
  },
});
