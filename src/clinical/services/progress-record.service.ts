import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, IsNull, Repository } from 'typeorm';
import { Patients } from '../../patients/patient.entity';
import { ProgressRecords } from '../entities/progress-record.entity';
import { CreateProgressRecordDto } from '../dto/create-progress-record.dto';
import { UpdateProgressRecordDto } from '../dto/update-progress-record.dto';
import { PatientAccessService } from '../../patients/patient-access.service';
import { MeasurementDefinition } from '../entities/measurement-definition.entity';
import { ProgressMeasurement } from '../entities/progress-measurement.entity';

@Injectable()
export class ProgressRecordService {
  constructor(
    @InjectRepository(ProgressRecords)
    private readonly progressRecordRepository: Repository<ProgressRecords>,
    @InjectRepository(Patients)
    private readonly patientsRepository: Repository<Patients>,
    private readonly patientAccessService: PatientAccessService,
  ) {}

  async findAll(
    patientId: number | undefined,
    userId: number,
  ): Promise<ProgressRecords[]> {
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

    const records = await this.progressRecordRepository.find({
      where: {
        deletedAt: IsNull(),
        patientId: In(accessiblePatientIds),
      },
      order: {
        recordDate: 'DESC',
        id: 'DESC',
      },
    });
    return this.attachMeasurements(records);
  }

  async findOne(
    id: number,
    userId: number,
    permission: 'reader' | 'editor' | 'owner' = 'reader',
  ): Promise<ProgressRecords> {
    const record = await this.progressRecordRepository.findOne({
      where: {
        id,
        deletedAt: IsNull(),
      },
    });

    if (!record) {
      throw new NotFoundException(
        `No se encontró el registro de progreso con ID ${id}`,
      );
    }

    await this.patientAccessService.requirePatientPermission(
      record.patientId,
      userId,
      permission,
    );
    return (await this.attachMeasurements([record]))[0];
  }

  async create(
    dto: CreateProgressRecordDto,
    userId: number,
  ): Promise<ProgressRecords> {
    await this.patientAccessService.requirePatientPermission(
      dto.patientId,
      userId,
      'editor',
    );
    await this.assertPatientExists(dto.patientId);

    if (!dto.measurements?.length && dto.weight === undefined) {
      throw new BadRequestException(
        'Agrega al menos una medición al registro de progreso.',
      );
    }

    return this.progressRecordRepository.manager.transaction(
      async (manager) => {
        const record = await manager.getRepository(ProgressRecords).save(
          manager.getRepository(ProgressRecords).create({
            patientId: dto.patientId,
            recordDate: new Date(dto.recordDate),
            weight: dto.weight ?? null,
            caloriesConsumed: dto.caloriesConsumed ?? null,
            caloriesTarget: dto.caloriesTarget ?? null,
            satisfactionLevel: dto.satisfactionLevel ?? null,
            notes: dto.notes ?? null,
          }),
        );
        const weight = await this.replaceMeasurements(
          manager,
          record.id,
          userId,
          dto.measurements ?? [],
          dto.weight,
        );
        record.weight = weight;
        await manager.getRepository(ProgressRecords).save(record);
        return (await this.attachMeasurements([record], manager))[0];
      },
    );
  }

  async update(
    id: number,
    dto: UpdateProgressRecordDto,
    userId: number,
  ): Promise<ProgressRecords> {
    const record = await this.findOne(id, userId, 'editor');

    if (dto.patientId !== undefined) {
      if (dto.patientId !== record.patientId) {
        await this.patientAccessService.requirePatientPermission(
          record.patientId,
          userId,
          'owner',
        );
      }
      await this.patientAccessService.requirePatientPermission(
        dto.patientId,
        userId,
        'editor',
      );
      await this.assertPatientExists(dto.patientId);
      record.patientId = dto.patientId;
    }

    if (dto.recordDate !== undefined) {
      record.recordDate = new Date(dto.recordDate);
    }
    if (dto.caloriesConsumed !== undefined) {
      record.caloriesConsumed = dto.caloriesConsumed;
    }
    if (dto.caloriesTarget !== undefined) {
      record.caloriesTarget = dto.caloriesTarget;
    }
    if (dto.satisfactionLevel !== undefined) {
      record.satisfactionLevel = dto.satisfactionLevel;
    }
    if (dto.notes !== undefined) record.notes = dto.notes;

    return this.progressRecordRepository.manager.transaction(
      async (manager) => {
        const saved = await manager.getRepository(ProgressRecords).save(record);
        if (dto.measurements !== undefined || dto.weight !== undefined) {
          const existing = await manager
            .getRepository(ProgressMeasurement)
            .find({
              where: { progressRecordId: saved.id },
            });
          const inputs =
            dto.measurements ??
            existing.map((measurement) => ({
              measurementDefinitionId: measurement.measurementDefinitionId,
              value: Number(measurement.value),
            }));
          const weight = await this.replaceMeasurements(
            manager,
            saved.id,
            userId,
            inputs,
            dto.weight,
          );
          saved.weight = weight;
          await manager.getRepository(ProgressRecords).save(saved);
        }
        return (await this.attachMeasurements([saved], manager))[0];
      },
    );
  }

  private async assertPatientExists(patientId: number): Promise<void> {
    const patient = await this.patientsRepository.findOne({
      where: { id: patientId, deletedAt: IsNull() },
    });

    if (!patient) {
      throw new NotFoundException('Paciente no encontrado');
    }
  }

  private async replaceMeasurements(
    manager: EntityManager,
    progressRecordId: number,
    userId: number,
    inputs: { measurementDefinitionId: number; value: number }[],
    legacyWeight?: number,
  ): Promise<number | null> {
    const definitionsRepository = manager.getRepository(MeasurementDefinition);
    const definitions = await definitionsRepository.find({
      where: [
        { nutritionistId: userId, status: 'active' },
        { nutritionistId: IsNull(), status: 'active' },
      ],
    });
    const definitionById = new Map(
      definitions.map((definition) => [definition.id, definition]),
    );
    const selected = new Map(
      inputs.map((input) => [input.measurementDefinitionId, input.value]),
    );
    const weightDefinition = definitions.find(
      (definition) => definition.code === 'weight',
    );
    if (legacyWeight !== undefined) {
      if (!weightDefinition) {
        throw new BadRequestException(
          'No está configurada la medición base de peso.',
        );
      }
      selected.set(weightDefinition.id, legacyWeight);
    }
    if (selected.size === 0) {
      throw new BadRequestException(
        'Agrega al menos una medición al registro de progreso.',
      );
    }
    for (const [definitionId, value] of selected) {
      if (!definitionById.has(definitionId)) {
        throw new BadRequestException(
          `La medición ${definitionId} no está disponible para este profesional.`,
        );
      }
      if (!Number.isFinite(value) || value < 0) {
        throw new BadRequestException('Los valores medidos deben ser válidos.');
      }
    }
    const missingRequired = definitions.filter(
      (definition) =>
        definition.requiredForCalculation && !selected.has(definition.id),
    );
    if (missingRequired.length > 0) {
      throw new BadRequestException(
        `Faltan mediciones requeridas: ${missingRequired.map((item) => item.name).join(', ')}.`,
      );
    }

    const repository = manager.getRepository(ProgressMeasurement);
    await repository.delete({ progressRecordId });
    await repository.save(
      [...selected.entries()].map(([measurementDefinitionId, value]) => {
        const definition = definitionById.get(measurementDefinitionId);
        if (!definition) {
          throw new BadRequestException('Definición de medición inválida.');
        }
        return repository.create({
          progressRecordId,
          measurementDefinitionId,
          value: String(value),
          unitSnapshot: definition.unit,
        });
      }),
    );
    const measuredWeight = weightDefinition
      ? selected.get(weightDefinition.id)
      : undefined;
    return measuredWeight ?? null;
  }

  private async attachMeasurements(
    records: ProgressRecords[],
    manager = this.progressRecordRepository.manager,
  ): Promise<ProgressRecords[]> {
    if (records.length === 0) return records;
    const measurements = await manager.getRepository(ProgressMeasurement).find({
      where: { progressRecordId: In(records.map((record) => record.id)) },
      order: { id: 'ASC' },
    });
    const byRecord = new Map<number, ProgressMeasurement[]>();
    for (const measurement of measurements) {
      const list = byRecord.get(measurement.progressRecordId) ?? [];
      list.push(measurement);
      byRecord.set(measurement.progressRecordId, list);
    }
    return records.map((record) => {
      record.measurements = byRecord.get(record.id) ?? [];
      return record;
    });
  }

  async remove(id: number, userId: number): Promise<void> {
    const record = await this.findOne(id, userId, 'editor');

    await this.progressRecordRepository.update(record.id, {
      deletedAt: new Date(),
    });
  }
}
