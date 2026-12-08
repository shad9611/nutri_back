import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, IsNull, Repository } from 'typeorm';

import { MealHistory } from '../entities/meal-history.entity';
import { Patients } from '../../patients/patient.entity';
import { CreateMealHistoryDto } from '../dto/create-meal-history.dto';
import { UpdateMealHistoryDto } from '../dto/update-meal-history.dto';
import { PatientAccessService } from '../../patients/patient-access.service';
import { MealHistoryFood } from '../entities/meal-history-food.entity';
import { DietMeals } from '../entities/diet-meal.entity';
import { SmaeCatalogService } from './smae-catalog.service';
import { SmaeNutritionalValue } from '../dto/smae-catalog.types';

interface PreparedMealFood {
  catalogFoodId: string;
  catalogEditionId: string;
  catalogPortionId: string | null;
  foodNameSnapshot: string;
  portionSnapshot: string | null;
  quantity: string;
  unitSnapshot: string;
  energyKcal: string | null;
  proteinGrams: string | null;
  carbohydratesGrams: string | null;
  lipidsGrams: string | null;
  fiberGrams: string | null;
  nutritionalSnapshot: Record<string, unknown>;
}

@Injectable()
export class MealHistoryService {
  constructor(
    @InjectRepository(MealHistory)
    private readonly historyRepository: Repository<MealHistory>,

    @InjectRepository(Patients)
    private readonly patientsRepository: Repository<Patients>,
    @InjectRepository(MealHistoryFood)
    private readonly historyFoodsRepository: Repository<MealHistoryFood>,
    private readonly patientAccessService: PatientAccessService,
    private readonly smaeCatalog: SmaeCatalogService,
  ) {}

  async list(
    patientId: number | undefined,
    userId: number,
  ): Promise<MealHistory[]> {
    const accessiblePatientIds =
      patientId === undefined
        ? await this.patientAccessService.accessiblePatientIds(userId)
        : [patientId];
    if (patientId !== undefined) {
      await this.patientAccessService.requirePatientPermission(
        patientId,
        userId,
        'reader',
      );
    }
    if (accessiblePatientIds.length === 0) return [];

    const records = await this.historyRepository.find({
      where: {
        deletedAt: IsNull(),
        patientId: In(accessiblePatientIds),
      },
      relations: { mealHistoryChanges: true },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
    return this.attachFoods(records);
  }

  async findById(
    id: number,
    userId: number,
    permission: 'reader' | 'editor' | 'owner' = 'reader',
  ): Promise<MealHistory> {
    const record = await this.historyRepository.findOne({
      where: { id, deletedAt: IsNull() },
      relations: { mealHistoryChanges: true },
    });

    if (!record) {
      throw new NotFoundException(
        'Registro del historial alimenticio no encontrado',
      );
    }

    await this.patientAccessService.requirePatientPermission(
      record.patientId,
      userId,
      permission,
    );
    return (await this.attachFoods([record]))[0];
  }

  async create(
    dto: CreateMealHistoryDto,
    userId: number,
  ): Promise<MealHistory> {
    await this.patientAccessService.requirePatientPermission(
      dto.patientId,
      userId,
      'editor',
    );
    const patient = await this.patientsRepository.findOne({
      where: {
        id: dto.patientId,
        deletedAt: IsNull(),
      },
    });

    if (!patient) {
      throw new NotFoundException('Paciente no encontrado');
    }

    if (!dto.foodItems?.length && dto.foods === undefined) {
      throw new BadRequestException(
        'Agrega alimentos consumidos para guardar el historial.',
      );
    }
    await this.validatePrescribedMeal(dto.patientId, dto.prescribedDietMealId);
    const preparedFoods = dto.foodItems
      ? await this.prepareFoodSnapshots(dto.foodItems)
      : [];
    const consumedAt = dto.consumedAt ? new Date(dto.consumedAt) : new Date();
    const calories =
      dto.foodItems !== undefined
        ? this.totalEnergy(preparedFoods)
        : (dto.calories ?? 0);
    const record = this.historyRepository.create({
      patientId: dto.patientId,
      name: dto.name?.trim() || 'Registro de consumo',
      mealTime: dto.mealTime?.trim() || consumedAt.toISOString().slice(11, 16),
      foods:
        dto.foods ??
        preparedFoods
          .map(
            (food) =>
              `${food.foodNameSnapshot} · ${food.quantity} ${food.unitSnapshot}`,
          )
          .join('\n'),
      calories,
      consumedAt,
      prescribedDietMealId: dto.prescribedDietMealId ?? null,
      notes: dto.notes ?? null,
    });

    return this.historyRepository.manager.transaction(async (manager) => {
      const saved = await manager.getRepository(MealHistory).save(record);
      if (preparedFoods.length > 0) {
        await manager.getRepository(MealHistoryFood).save(
          preparedFoods.map((food) =>
            manager.getRepository(MealHistoryFood).create({
              mealHistoryId: saved.id,
              ...food,
            }),
          ),
        );
      }
      return (await this.attachFoods([saved], manager))[0];
    });
  }

  async update(
    id: number,
    dto: UpdateMealHistoryDto,
    userId: number,
  ): Promise<MealHistory> {
    const current = await this.findById(id, userId, 'editor');
    const nextPatientId = dto.patientId ?? current.patientId;
    if (dto.foodItems !== undefined && dto.foodItems.length === 0) {
      throw new BadRequestException(
        'El detalle del consumo debe incluir al menos un alimento.',
      );
    }
    const preparedFoods = dto.foodItems
      ? await this.prepareFoodSnapshots(dto.foodItems)
      : undefined;

    if (dto.patientId !== undefined) {
      if (dto.patientId !== current.patientId) {
        await this.patientAccessService.requirePatientPermission(
          current.patientId,
          userId,
          'owner',
        );
      }
      await this.patientAccessService.requirePatientPermission(
        dto.patientId,
        userId,
        'editor',
      );
      const patient = await this.patientsRepository.findOne({
        where: {
          id: dto.patientId,
          deletedAt: IsNull(),
        },
      });

      if (!patient) {
        throw new NotFoundException('Paciente no encontrado');
      }

      current.patientId = dto.patientId;
    }

    await this.validatePrescribedMeal(
      nextPatientId,
      dto.prescribedDietMealId ?? current.prescribedDietMealId,
    );
    if (dto.name !== undefined) current.name = dto.name;
    if (dto.mealTime !== undefined) current.mealTime = dto.mealTime;
    if (dto.consumedAt !== undefined)
      current.consumedAt = new Date(dto.consumedAt);
    if (dto.prescribedDietMealId !== undefined) {
      current.prescribedDietMealId = dto.prescribedDietMealId ?? null;
    }
    if (preparedFoods !== undefined) {
      current.foods = preparedFoods
        .map(
          (food) =>
            `${food.foodNameSnapshot} · ${food.quantity} ${food.unitSnapshot}`,
        )
        .join('\n');
      current.calories = this.totalEnergy(preparedFoods);
    } else {
      if (dto.foods !== undefined) current.foods = dto.foods;
      if (dto.calories !== undefined) current.calories = dto.calories;
    }
    if (dto.notes !== undefined) current.notes = dto.notes;

    return this.historyRepository.manager.transaction(async (manager) => {
      const saved = await manager.getRepository(MealHistory).save(current);
      if (preparedFoods !== undefined) {
        const repository = manager.getRepository(MealHistoryFood);
        await repository.delete({ mealHistoryId: saved.id });
        await repository.save(
          preparedFoods.map((food) =>
            repository.create({ mealHistoryId: saved.id, ...food }),
          ),
        );
      } else if (dto.foods !== undefined || dto.calories !== undefined) {
        await manager
          .getRepository(MealHistoryFood)
          .delete({ mealHistoryId: saved.id });
      }
      return (await this.attachFoods([saved], manager))[0];
    });
  }

  async remove(id: number, userId: number): Promise<void> {
    const record = await this.findById(id, userId, 'editor');

    await this.historyRepository.update(record.id, {
      deletedAt: new Date(),
    });
  }

  private async prepareFoodSnapshots(
    items: NonNullable<CreateMealHistoryDto['foodItems']>,
  ): Promise<PreparedMealFood[]> {
    return Promise.all(
      items.map(async (item) => {
        const response = await this.smaeCatalog.getFoodNutritionalData(
          item.catalogFoodId,
          item.catalogPortionId ?? undefined,
        );
        if (response.foodId !== item.catalogFoodId) {
          throw new BadRequestException(
            'SMAE devolvió datos de un alimento distinto al solicitado.',
          );
        }
        const portion = item.catalogPortionId
          ? response.portions.find(
              (entry) => entry.portion.id === item.catalogPortionId,
            )
          : response.portions.length === 1
            ? response.portions[0]
            : undefined;
        if (!portion) {
          throw new BadRequestException(
            item.catalogPortionId
              ? `La porción ${item.catalogPortionId} no pertenece al alimento seleccionado.`
              : 'Selecciona una porción SMAE para este alimento.',
          );
        }
        const values = portion.values.map((value) =>
          this.scaleNutritionalValue(value, item.quantity),
        );
        const numeric = (pattern: RegExp): string | null => {
          const value = values.find((entry) => pattern.test(entry.code));
          return value?.numericValue ?? null;
        };
        const unit = portion.portion.unitOriginal ?? item.unitSnapshot;
        const portionLabel =
          portion.portion.suggestedQuantityText ??
          portion.portion.portionNotes ??
          null;
        return {
          catalogFoodId: item.catalogFoodId,
          catalogEditionId: item.catalogEditionId,
          catalogPortionId: portion.portion.id,
          foodNameSnapshot: item.foodNameSnapshot.trim(),
          portionSnapshot: portionLabel,
          quantity: String(item.quantity),
          unitSnapshot: unit,
          energyKcal: numeric(/energy|kcal|calor/i),
          proteinGrams: numeric(/protein/i),
          carbohydratesGrams: numeric(/carbohydrat/i),
          lipidsGrams: numeric(/lipid|fat/i),
          fiberGrams: numeric(/fiber/i),
          nutritionalSnapshot: {
            foodId: response.foodId,
            editionId: item.catalogEditionId,
            portion: portion.portion,
            values,
          },
        };
      }),
    );
  }

  private scaleNutritionalValue(
    value: SmaeNutritionalValue,
    quantity: number,
  ): SmaeNutritionalValue {
    const numericValue =
      value.valueStatus === 'known' && value.numericValue !== null
        ? String(Number(value.numericValue) * quantity)
        : null;
    return { ...value, numericValue };
  }

  private totalEnergy(foods: PreparedMealFood[]): number {
    return Math.round(
      foods.reduce((total, food) => total + Number(food.energyKcal ?? 0), 0),
    );
  }

  private async validatePrescribedMeal(
    patientId: number,
    dietMealId: number | null | undefined,
  ): Promise<void> {
    if (dietMealId == null) return;
    const meal = await this.historyRepository.manager
      .getRepository(DietMeals)
      .findOne({ where: { id: dietMealId }, relations: { diet: true } });
    if (!meal || meal.diet.patientId !== patientId) {
      throw new BadRequestException(
        'La comida prescrita no pertenece a una dieta de este paciente.',
      );
    }
  }

  private async attachFoods(
    records: MealHistory[],
    manager: EntityManager = this.historyRepository.manager,
  ): Promise<MealHistory[]> {
    if (records.length === 0) return records;
    const foods = await manager.getRepository(MealHistoryFood).find({
      where: { mealHistoryId: In(records.map((record) => record.id)) },
      order: { id: 'ASC' },
    });
    const byRecord = new Map<number, MealHistoryFood[]>();
    for (const food of foods) {
      const list = byRecord.get(food.mealHistoryId) ?? [];
      list.push(food);
      byRecord.set(food.mealHistoryId, list);
    }
    return records.map((record) => {
      record.consumedFoods = byRecord.get(record.id) ?? [];
      return record;
    });
  }
}
