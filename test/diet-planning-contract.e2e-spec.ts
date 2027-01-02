import 'reflect-metadata';
import {
  INestApplication,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { DietsController } from '../src/clinical/controllers/diets.controller';
import { NutritionCatalogController } from '../src/clinical/controllers/nutrition-catalog.controller';
import { DietsService } from '../src/clinical/services/diets.service';
import { DietMealPlanningService } from '../src/clinical/services/diet-meal-planning.service';
import { NutritionCatalogReaderService } from '../src/clinical/services/nutrition-catalog-reader.service';
import { ResponseTransformInterceptor } from '../src/common/interceptors/response-transform.interceptor';

describe('Contratos HTTP de planificación', () => {
  let app: INestApplication;
  const planning = {
    getEditor: jest.fn().mockResolvedValue({ id: 1, meals: [] }),
    replaceMeals: jest
      .fn()
      .mockResolvedValue({ id: 1, meals: [{ id: 2, items: [] }] }),
  };
  const catalog = {
    listGroups: jest.fn().mockResolvedValue([{ id: 1, name: 'Cereales' }]),
    listFoods: jest.fn().mockResolvedValue({
      items: [{ id: 3, name: 'Arroz' }],
      total: 1,
      page: 1,
      limit: 30,
    }),
    getFoodDetails: jest.fn().mockResolvedValue({
      id: 3,
      groups: [],
      variants: [{ id: 4, nutrients: [] }],
    }),
    listPortions: jest.fn().mockResolvedValue([]),
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [DietsController, NutritionCatalogController],
      providers: [
        { provide: DietsService, useValue: {} },
        { provide: DietMealPlanningService, useValue: planning },
        { provide: NutritionCatalogReaderService, useValue: catalog },
      ],
    }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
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

  afterAll(async () => {
    await app.close();
  });

  it('devuelve el catálogo con la envoltura consumida por la web', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/food-groups')
      .expect(200)
      .expect({ success: true, data: [{ id: 1, name: 'Cereales' }] });
    await request(app.getHttpServer())
      .get('/api/v1/foods?page=1&limit=30&search=arroz')
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.items[0].name).toBe('Arroz');
        expect(catalog.listFoods).toHaveBeenCalledWith(
          expect.objectContaining({ page: 1, limit: 30, search: 'arroz' }),
        );
      });
    await request(app.getHttpServer()).get('/api/v1/foods/3').expect(200);
  });

  it('recibe las comidas estructuradas y permite recuperar el editor', async () => {
    const meals = [
      {
        name: 'Desayuno',
        mealTime: '08:00',
        displayOrder: 0,
        notes: null,
        items: [{ foodVariantId: 4, quantity: 150, unit: 'g', sortOrder: 0 }],
      },
    ];
    await request(app.getHttpServer())
      .put('/api/v1/diets/1/meals')
      .send({ meals })
      .expect(200);
    expect(planning.replaceMeals).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ meals }),
    );
    await request(app.getHttpServer())
      .get('/api/v1/diets/1/editor')
      .expect(200)
      .expect({ success: true, data: { id: 1, meals: [] } });
  });

  it('rechaza cantidades y horarios inválidos antes de guardar', async () => {
    planning.replaceMeals.mockClear();
    await request(app.getHttpServer())
      .put('/api/v1/diets/1/meals')
      .send({
        meals: [
          {
            name: 'Desayuno',
            mealTime: '25:90',
            items: [{ foodVariantId: 4, quantity: -1, unit: 'g' }],
          },
        ],
      })
      .expect(400);
    expect(planning.replaceMeals).not.toHaveBeenCalled();
  });
});

describe('Planificación HTTP con servicio real y repositorios en memoria', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const { DataSource } = await import('typeorm');
    const { Diets } = await import('../src/clinical/entities/diet.entity');
    const { DietMeals } =
      await import('../src/clinical/entities/diet-meal.entity');
    const { DietMealItems, DietItemNutrientSnapshots } =
      await import('../src/clinical/entities/diet-planning.entity');
    const {
      FoodVariants,
      Foods,
      FoodNutrientValues,
      FoodPortions,
      FoodExchangeItems,
      FoodExchanges,
      ExchangeSystems,
      Nutrients,
    } = await import('../src/clinical/entities/nutrition-catalog.entity');
    const { DietItemCalculationService } =
      await import('../src/clinical/services/diet-item-calculation.service');
    const { DietNutritionCalculatorService } =
      await import('../src/clinical/services/diet-nutrition-calculator.service');

    type Row = Record<string, unknown>;
    class MemoryRepository {
      constructor(public rows: Row[] = []) {}
      async find() {
        return [...this.rows];
      }
      async findOne() {
        return this.rows[0] ?? null;
      }
      create(value: Row) {
        return value;
      }
      async save(value: Row | Row[]) {
        const saveOne = (row: Row) => {
          const saved = { ...row, id: row.id ?? this.rows.length + 1 };
          this.rows.push(saved);
          return saved;
        };
        return Array.isArray(value) ? value.map(saveOne) : saveOne(value);
      }
      async delete() {
        this.rows = [];
      }
    }
    const repositories = new Map<unknown, MemoryRepository>([
      [Diets, new MemoryRepository([{ id: 1, name: 'Plan', status: 'draft' }])],
      [DietMeals, new MemoryRepository()],
      [DietMealItems, new MemoryRepository()],
      [DietItemNutrientSnapshots, new MemoryRepository()],
      [
        FoodVariants,
        new MemoryRepository([{ id: 4, foodId: 3, name: 'Cocido' }]),
      ],
      [Foods, new MemoryRepository([{ id: 3, name: 'Arroz' }])],
      [
        FoodNutrientValues,
        new MemoryRepository([
          {
            foodVariantId: 4,
            nutrientId: 7,
            sourceId: 2,
            amount: '80',
            basisQuantity: '100',
            basisUnit: 'g',
          },
        ]),
      ],
      [
        Nutrients,
        new MemoryRepository([{ id: 7, code: 'energy_kcal', unit: 'kcal' }]),
      ],
      ...[FoodPortions, FoodExchangeItems, FoodExchanges, ExchangeSystems].map(
        (entity): [unknown, MemoryRepository] => [
          entity,
          new MemoryRepository(),
        ],
      ),
    ]);
    const manager = {
      getRepository: (entity: unknown) => repositories.get(entity)!,
    };
    const dataSource = {
      transaction: (work: (value: typeof manager) => unknown) => work(manager),
    };
    const planning = new DietMealPlanningService(
      dataSource as unknown as InstanceType<typeof DataSource>,
      new DietItemCalculationService(new DietNutritionCalculatorService()),
    );
    const module = await Test.createTestingModule({
      controllers: [DietsController],
      providers: [
        { provide: DietsService, useValue: {} },
        { provide: DietMealPlanningService, useValue: planning },
      ],
    }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalInterceptors(new ResponseTransformInterceptor());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('guarda y recupera una comida con su aporte calculado', async () => {
    await request(app.getHttpServer())
      .put('/api/v1/diets/1/meals')
      .send({
        meals: [
          {
            name: 'Desayuno',
            mealTime: '08:00',
            items: [{ foodVariantId: 4, quantity: 150, unit: 'g' }],
          },
        ],
      })
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.meals[0].calories).toBe(120);
        expect(body.data.meals[0].items[0].quantityGrams).toBe('150');
      });
    await request(app.getHttpServer())
      .get('/api/v1/diets/1/editor')
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.meals[0].items[0]).toMatchObject({
          foodName: 'Arroz',
          foodVariantName: 'Cocido',
          nutrients: [{ sourceId: 2, amount: '120' }],
        });
      });
  });
});
