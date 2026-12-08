import { ValidationPipe, VersioningType } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import request from 'supertest';
import { AuthController } from '../src/auth/auth.controller';
import { AuthService } from '../src/auth/auth.service';
import { PasswordResetService } from '../src/auth/password-reset.service';
import { ResponseTransformInterceptor } from '../src/common/interceptors/response-transform.interceptor';
import { DietsController } from '../src/clinical/controllers/diets.controller';
import { DietsService } from '../src/clinical/services/diets.service';
import { FoodGroupsController } from '../src/clinical/controllers/nutrition-catalog.controller';
import { NutritionCatalogService } from '../src/clinical/services/nutrition-catalog.service';
import { NutritionConfigController } from '../src/clinical/nutrition-config/nutrition-config.controller';
import { NutritionConfigService } from '../src/clinical/nutrition-config/nutrition-config.service';
import { TransactionInterceptor } from '../src/database/transaction/transaction.interceptor';
import {
  PatientAccessController,
  PatientsController,
} from '../src/patients/patients.controller';
import { PatientAccessService } from '../src/patients/patient-access.service';
import { PatientsService } from '../src/patients/patients.service';
import { UsersController } from '../src/users/user.controller';
import { UsersService } from '../src/users/users.service';

jest.mock('@nestjs/swagger', () => ({
  ApiBearerAuth: () => () => undefined,
  ApiTags: () => () => undefined,
}));

jest.mock('@nestjs/jwt', () => ({
  JwtService: class {},
}));

jest.mock('@nestjs/mapped-types', () => ({
  PartialType: (parent: new (...args: never[]) => object) =>
    class extends parent {},
}));

jest.mock('../src/auth/guards/jwt-auth.guard', () => ({
  JwtAuthGuard: class {
    canActivate() {
      return true;
    }
  },
}));

describe('HTTP contracts (e2e)', () => {
  let app: INestApplication;
  const authService = {
    login: jest.fn(),
    register: jest.fn(),
  };
  const passwordResetService = {
    request: jest.fn(),
    confirm: jest.fn(),
  };
  const usersService = {
    findById: jest.fn(),
    toResponse: jest.fn(),
    updateProfile: jest.fn(),
    updateAvatar: jest.fn(),
    updatePassword: jest.fn(),
    delete: jest.fn(),
  };
  const patientsService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };
  const patientAccessService = {
    listAccess: jest.fn(),
    grantAccess: jest.fn(),
    revokeAccess: jest.fn(),
    transferOwnership: jest.fn(),
    requirePatientPermission: jest.fn(),
  };
  const nutritionConfigService = {
    findByPatientId: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  };
  const dietsService = {
    list: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };
  const nutritionCatalogService = {
    listFoodGroups: jest.fn(),
    findFoodGroup: jest.fn(),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [
        AuthController,
        UsersController,
        PatientsController,
        PatientAccessController,
        NutritionConfigController,
        DietsController,
        FoodGroupsController,
      ],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: PasswordResetService, useValue: passwordResetService },
        { provide: UsersService, useValue: usersService },
        { provide: PatientsService, useValue: patientsService },
        { provide: PatientAccessService, useValue: patientAccessService },
        { provide: NutritionConfigService, useValue: nutritionConfigService },
        { provide: DietsService, useValue: dietsService },
        { provide: NutritionCatalogService, useValue: nutritionCatalogService },
      ],
    })
      .overrideInterceptor(TransactionInterceptor)
      .useValue({
        intercept: (_context: unknown, next: { handle: () => unknown }) =>
          next.handle(),
      })
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    app.use((req: Request, _res: Response, next: NextFunction) => {
      Object.assign(req, {
        user: {
          id: 42,
          name: 'Ada Nutri',
          email: 'ada@example.com',
          role: 'nutritionist',
          professionalLicense: null,
          professionalLicenseStatus: null,
          status: true,
          avatarUrl: null,
        },
      });
      next();
    });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    app.useGlobalInterceptors(new ResponseTransformInterceptor());
    await app.init();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns the login contract inside the standard response envelope', async () => {
    const result = {
      accessToken: 'signed-token',
      user: { id: 42, name: 'Ada Nutri', avatarUrl: null },
    };
    authService.login.mockResolvedValue(result);

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'ada@example.com', password: 'secret1' })
      .expect(200)
      .expect({ success: true, data: result });
  });

  it('returns registration data with the same user response contract', async () => {
    const result = {
      accessToken: 'signed-token',
      user: { id: 42, name: 'Ada Nutri', avatarUrl: null },
    };
    authService.register.mockResolvedValue(result);

    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        name: 'Ada Nutri',
        email: 'ada@example.com',
        password: 'secret1',
        role: 'client',
      })
      .expect(201)
      .expect({ success: true, data: result });
  });

  it('returns the authenticated user using the public user shape', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .expect(200)
      .expect({
        success: true,
        data: {
          id: 42,
          name: 'Ada Nutri',
          email: 'ada@example.com',
          role: 'nutritionist',
          professionalLicense: null,
          professionalLicenseStatus: null,
          status: true,
          avatarUrl: null,
        },
      });
  });

  it('protects user lookup and only permits access to the current account', async () => {
    const databaseUser = { id: 42, passwordHash: 'private' };
    const publicUser = { id: 42, name: 'Ada Nutri', avatarUrl: null };
    usersService.findById.mockResolvedValue(databaseUser);
    usersService.toResponse.mockResolvedValue(publicUser);

    await request(app.getHttpServer())
      .get('/api/v1/users/42')
      .expect(200)
      .expect({ success: true, data: publicUser });
    await request(app.getHttpServer()).get('/api/v1/users/43').expect(403);
  });

  it('updates only the authenticated account profile', async () => {
    const databaseUser = { id: 42, name: 'Ada Actualizada' };
    const publicUser = { id: 42, name: 'Ada Actualizada', avatarUrl: null };
    usersService.updateProfile.mockResolvedValue(databaseUser);
    usersService.toResponse.mockResolvedValue(publicUser);

    await request(app.getHttpServer())
      .patch('/api/v1/users/me')
      .send({ name: 'Ada Actualizada' })
      .expect(200)
      .expect({ success: true, data: publicUser });
    expect(usersService.updateProfile).toHaveBeenCalledWith(
      42,
      'Ada Actualizada',
    );
  });

  it('accepts patient creation and returns the created patient', async () => {
    const patient = { id: 18, name: 'Paciente Uno', age: 29 };
    patientsService.create.mockResolvedValue(patient);

    await request(app.getHttpServer())
      .post('/api/v1/patients')
      .send({
        name: 'Paciente Uno',
        email: 'patient@example.com',
        phone: '5551234567',
        age: '29',
        gender: 'female',
      })
      .expect(201)
      .expect({ success: true, data: patient });
  });

  it('accepts patient updates with transformed numeric fields', async () => {
    const patient = { id: 18, name: 'Paciente Dos', age: 30 };
    patientsService.update.mockResolvedValue(patient);

    await request(app.getHttpServer())
      .patch('/api/v1/patients/18')
      .send({ age: '30' })
      .expect(200)
      .expect({ success: true, data: patient });
    expect(patientsService.update).toHaveBeenCalledWith(18, { age: 30 }, 42);
  });

  it('creates a diet with the declared date and numeric DTO fields', async () => {
    const diet = { id: 9, name: 'Plan semanal', calories: 1800 };
    dietsService.create.mockResolvedValue(diet);

    await request(app.getHttpServer())
      .post('/api/v1/diets')
      .send({
        name: 'Plan semanal',
        startDate: '2026-10-26',
        calories: '1800',
      })
      .expect(201)
      .expect({ success: true, data: diet });
  });

  it('checks patient permission before creating nutrition configuration', async () => {
    const config = { patientId: 18, proteinPercentage: 20 };
    patientAccessService.requirePatientPermission.mockResolvedValue(undefined);
    nutritionConfigService.create.mockResolvedValue(config);

    await request(app.getHttpServer())
      .post('/api/v1/patients/18/nutrition-config')
      .expect(201)
      .expect({ success: true, data: config });
    expect(patientAccessService.requirePatientPermission).toHaveBeenCalledWith(
      18,
      42,
      'editor',
    );
  });

  it('accepts nutrition-config updates only after editor permission', async () => {
    const config = { patientId: 18, proteinPercentage: 25 };
    patientAccessService.requirePatientPermission.mockResolvedValue(undefined);
    nutritionConfigService.update.mockResolvedValue(config);

    await request(app.getHttpServer())
      .put('/api/v1/patients/18/nutrition-config')
      .send({
        proteinPercentage: 25,
        carbohydratePercentage: 50,
        fatPercentage: 25,
        waterMlPerKg: 35,
        fiberGramsPer1000Kcal: 14,
        energyAdjustmentType: 'fixed',
        energyAdjustmentValue: 0,
      })
      .expect(200)
      .expect({ success: true, data: config });
    expect(patientAccessService.requirePatientPermission).toHaveBeenCalledWith(
      18,
      42,
      'editor',
    );
  });

  it('exposes nutrition catalog read routes without requiring a write DTO', async () => {
    const groups = [{ id: 1, code: 'fruit', name: 'Frutas' }];
    nutritionCatalogService.listFoodGroups.mockResolvedValue(groups);

    await request(app.getHttpServer())
      .get('/api/v1/food-groups')
      .expect(200)
      .expect({ success: true, data: groups });
  });
});
