import { readFileSync } from 'node:fs';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { configuration, validateEnvironment } from './config/configuration';
import { RedisModule } from './redis/redis.module';
import { PatientsModule } from './patients/patients.module';
import { ClinicalModule } from './clinical/clinical.module';
import { UsersModule } from './users/user.module';
import { AuthModule } from './auth/auth.module';
import { NutritionConfigModule } from './clinical/nutrition-config/nutrition-config.module';
import { DatabaseModule } from './database/transaction/transaction-module';
import { StorageModule } from './storage/storage.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { MailModule } from './mail/mail.module';
import { AdminModule } from './admin/admin.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      envFilePath: [
        `.env.${process.env.NODE_ENV ?? 'development'}.local`,
        '.env.local',
        `.env.${process.env.NODE_ENV ?? 'development'}`,
        '.env',
      ],
      load: [configuration],
      validate: validateEnvironment,
    }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        throttlers: [
          {
            ttl: configService.getOrThrow<number>('throttle.ttl'),
            limit: configService.getOrThrow<number>('throttle.limit'),
          },
        ],
      }),
    }),
    // Las pruebas no deben requerir servicios Docker externos para compilarse.
    ...(process.env.NODE_ENV === 'test'
      ? []
      : [
          TypeOrmModule.forRootAsync({
            inject: [ConfigService],
            useFactory: (configService: ConfigService) => {
              const serverPublicKeyPath = configService.get<string>(
                'database.serverPublicKeyPath',
              );

              return {
                type: 'mysql' as const,
                host: configService.getOrThrow<string>('database.host'),
                port: configService.getOrThrow<number>('database.port'),
                username: configService.getOrThrow<string>('database.username'),
                password: configService.get<string>('database.password'),
                database: configService.getOrThrow<string>('database.name'),
                autoLoadEntities: true,
                synchronize: false,
                retryAttempts: 5,
                retryDelay: 3000,
                extra: serverPublicKeyPath
                  ? {
                      serverPublicKey: readFileSync(serverPublicKeyPath, 'utf8'),
                    }
                  : undefined,
              };
            },
          }),
        ]),
    RedisModule,
    MailModule,
    ...(process.env.NODE_ENV === 'test' ? [] : [PatientsModule]),
    ...(process.env.NODE_ENV === 'test' ? [] : [ClinicalModule]),
    ...(process.env.NODE_ENV === 'test' ? [] : [NutritionConfigModule]),
    DatabaseModule,
    UsersModule,
    AdminModule,
    AuthModule,
    StorageModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}
