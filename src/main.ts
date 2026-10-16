import { ValidationPipe, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory, HttpAdapterHost } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { ResponseTransformInterceptor } from './common/interceptors/response-transform.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  const { httpAdapter } = app.get(HttpAdapterHost);

  app.use(helmet());

  app.enableCors({
    origin: configService.get<string[]>('app.corsOrigins') ?? false,
    credentials: true,
  });

  app.setGlobalPrefix('api');

  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  app.useGlobalFilters(new HttpExceptionFilter(httpAdapter));
  app.useGlobalInterceptors(new ResponseTransformInterceptor());
  app.enableShutdownHooks();

  if (configService.get<string>('app.environment') !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Nutri Track API')
      .setDescription(
        'API para pacientes, dietas, catálogo nutricional y seguimiento clínico.',
      )
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);

    SwaggerModule.setup('docs', app, document, {
      useGlobalPrefix: true,
      jsonDocumentUrl: 'docs-json',
    });
  }

  const port = configService.getOrThrow<number>('app.port');

  await app.listen(port, '0.0.0.0');

  if (process.env.NODE_ENV === 'development') {
    console.log(`🚀 API listening on port ${port}`);
    console.log('PORT env:', process.env.PORT);
    console.log('Configured port:', configService.get<number>('app.port'));
    console.log(
      'CORS origins:',
      configService.get<string[]>('app.corsOrigins'),
    );
  }
}

void bootstrap();
