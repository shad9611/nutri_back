import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';

import { Patients } from '../../patients/patient.entity';
import { CreateDietDto } from '../dto/create-diet.dto';
import { UpdateDietDto } from '../dto/update-diet.dto';
import { Diets } from '../entities/diet.entity';

@Injectable()
export class DietsService {
  constructor(
    @InjectRepository(Diets)
    private readonly dietsRepository: Repository<Diets>,

    @InjectRepository(Patients)
    private readonly patientsRepository: Repository<Patients>,
  ) {}

  async list(patientId?: number): Promise<Diets[]> {
    return this.dietsRepository.find({
      where: {
        deletedAt: IsNull(),
        ...(patientId !== undefined ? { patientId } : {}),
      },
      relations: { dietMeals: true },
      order: { id: 'DESC' },
    });
  }

  async findById(id: number): Promise<Diets> {
    const diet = await this.dietsRepository.findOne({
      where: { id, deletedAt: IsNull() },
      relations: { dietMeals: true },
    });

    if (!diet) {
      throw new NotFoundException('Plan alimenticio no encontrado');
    }

    return diet;
  }

  async create(dto: CreateDietDto): Promise<Diets> {
    if (dto.patientId != null) {
      const patient = await this.patientsRepository.findOne({
        where: {
          id: dto.patientId,
          deletedAt: IsNull(),
        },
      });

      if (!patient) {
        throw new NotFoundException('Paciente no encontrado');
      }
    }

    if (dto.templateId != null) {
      await this.findById(dto.templateId);
    }

    const diet = this.dietsRepository.create({
      patientId: dto.patientId ?? null,
      templateId: dto.templateId ?? null,
      name: dto.name,
      startDate: new Date(dto.startDate),
      endDate: dto.endDate ? new Date(dto.endDate) : null,
      calories: dto.calories,
      objective: dto.objective ?? null,
      notes: dto.notes ?? null,
      status: dto.status ?? 'active',
    });

    return this.dietsRepository.save(diet);
  }

  async update(id: number, dto: UpdateDietDto): Promise<Diets> {
    const current = await this.findById(id);

    if (dto.patientId != null) {
      const patient = await this.patientsRepository.findOne({
        where: {
          id: dto.patientId,
          deletedAt: IsNull(),
        },
      });

      if (!patient) {
        throw new NotFoundException('Paciente no encontrado');
      }
    }

    if (dto.templateId != null) {
      await this.validateTemplate(dto.templateId, id);
    }

    Object.assign(current, {
      ...(dto.patientId !== undefined && {
        patientId: dto.patientId,
      }),
      ...(dto.templateId !== undefined && {
        templateId: dto.templateId,
      }),
      ...(dto.name !== undefined && { name: dto.name }),
      ...(dto.startDate !== undefined && {
        startDate: new Date(dto.startDate),
      }),
      ...(dto.endDate !== undefined && {
        endDate: dto.endDate ? new Date(dto.endDate) : null,
      }),
      ...(dto.calories !== undefined && {
        calories: dto.calories,
      }),
      ...(dto.objective !== undefined && {
        objective: dto.objective,
      }),
      ...(dto.notes !== undefined && { notes: dto.notes }),
      ...(dto.status !== undefined && { status: dto.status }),
    });

    return this.dietsRepository.save(current);
  }

  private async validateTemplate(
    templateId: number,
    dietId: number,
  ): Promise<void> {
    let template = await this.findById(templateId);
    const visited = new Set<number>();

    while (true) {
      if (template.id === dietId || visited.has(template.id)) {
        throw new BadRequestException(
          'La plantilla seleccionada genera una referencia circular',
        );
      }

      visited.add(template.id);

      if (template.templateId == null) {
        return;
      }

      template = await this.findById(template.templateId);
    }
  }

  async remove(id: number): Promise<void> {
    const diet = await this.findById(id);

    await this.dietsRepository.update(diet.id, {
      deletedAt: new Date(),
    });
  }
}
