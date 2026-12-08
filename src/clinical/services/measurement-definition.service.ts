import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { PatientAccessService } from '../../patients/patient-access.service';
import {
  CreateMeasurementDefinitionDto,
  UpdateMeasurementDefinitionDto,
} from '../dto/measurement-definition.dto';
import { MeasurementDefinition } from '../entities/measurement-definition.entity';

@Injectable()
export class MeasurementDefinitionService {
  constructor(
    @InjectRepository(MeasurementDefinition)
    private readonly definitions: Repository<MeasurementDefinition>,
    private readonly patientAccess: PatientAccessService,
  ) {}

  async list(userId: number): Promise<MeasurementDefinition[]> {
    await this.patientAccess.requireProfessionalUser(userId);
    return this.definitions.find({
      where: [
        { nutritionistId: userId },
        { nutritionistId: IsNull(), status: 'active' },
      ],
      order: { name: 'ASC', id: 'ASC' },
    });
  }

  async create(
    userId: number,
    dto: CreateMeasurementDefinitionDto,
  ): Promise<MeasurementDefinition> {
    await this.patientAccess.requireProfessionalUser(userId);
    return this.definitions.save(
      this.definitions.create({
        nutritionistId: userId,
        code: dto.code.trim(),
        name: dto.name.trim(),
        unit: dto.unit.trim(),
        requiredForCalculation: dto.requiredForCalculation,
        formulaKey: dto.formulaKey?.trim() || null,
        status: 'active',
      }),
    );
  }

  async update(
    id: number,
    userId: number,
    dto: UpdateMeasurementDefinitionDto,
  ): Promise<MeasurementDefinition> {
    await this.patientAccess.requireProfessionalUser(userId);
    const definition = await this.definitions.findOne({
      where: { id, nutritionistId: userId },
    });
    if (!definition) {
      throw new NotFoundException('Definición de medición no encontrada.');
    }
    Object.assign(definition, {
      ...(dto.code !== undefined && { code: dto.code.trim() }),
      ...(dto.name !== undefined && { name: dto.name.trim() }),
      ...(dto.unit !== undefined && { unit: dto.unit.trim() }),
      ...(dto.requiredForCalculation !== undefined && {
        requiredForCalculation: dto.requiredForCalculation,
      }),
      ...(dto.formulaKey !== undefined && {
        formulaKey: dto.formulaKey?.trim() || null,
      }),
      ...(dto.status !== undefined && { status: dto.status }),
    });
    return this.definitions.save(definition);
  }

  async remove(id: number, userId: number): Promise<void> {
    await this.patientAccess.requireProfessionalUser(userId);
    const definition = await this.definitions.findOne({
      where: { id, nutritionistId: userId },
    });
    if (!definition) {
      throw new NotFoundException('Definición de medición no encontrada.');
    }
    definition.status = 'inactive';
    await this.definitions.save(definition);
  }
}
