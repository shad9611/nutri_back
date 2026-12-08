import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';

import { Patients } from '../../patients/patient.entity';
import { CreateDietDto } from '../dto/create-diet.dto';
import { UpdateDietDto } from '../dto/update-diet.dto';
import { Diets } from '../entities/diet.entity';
import { PatientAccessService } from '../../patients/patient-access.service';
import { PatientPermission } from '../../patients/patient-professional-access.entity';
import { DietChangeAudit } from '../entities/diet-change-audit.entity';
import { NutritionistSettings } from '../../patients/nutritionist-settings.entity';

@Injectable()
export class DietsService {
  constructor(
    @InjectRepository(Diets)
    private readonly dietsRepository: Repository<Diets>,

    @InjectRepository(Patients)
    private readonly patientsRepository: Repository<Patients>,
    @InjectRepository(NutritionistSettings)
    private readonly nutritionistSettingsRepository: Repository<NutritionistSettings>,
    private readonly patientAccessService: PatientAccessService,
  ) {}

  async list(patientId: number | undefined, userId: number): Promise<Diets[]> {
    await this.patientAccessService.requireProfessionalUser(userId);
    const builder = this.dietsRepository
      .createQueryBuilder('diet')
      .leftJoinAndSelect('diet.dietMeals', 'dietMeal')
      .where('diet.deletedAt IS NULL')
      .orderBy('diet.id', 'DESC');

    if (patientId !== undefined) {
      await this.patientAccessService.requirePatientPermission(
        patientId,
        userId,
        'reader',
      );
      builder.andWhere('diet.patientId = :patientId', { patientId });
    } else {
      const patientIds =
        await this.patientAccessService.accessiblePatientIds(userId);
      builder.andWhere(
        patientIds.length > 0
          ? '(diet.patientId IS NULL OR diet.patientId IN (:...patientIds))'
          : 'diet.patientId IS NULL',
        patientIds.length > 0 ? { patientIds } : {},
      );
    }
    return builder.getMany();
  }

  async listForPatientAccount(userId: number): Promise<Diets[]> {
    const patient = await this.patientsRepository.findOne({
      where: { userId, deletedAt: IsNull(), status: 'active' },
      select: { id: true },
    });
    if (!patient) {
      throw new NotFoundException('No hay un expediente activo vinculado.');
    }

    return this.dietsRepository.find({
      where: {
        patientId: patient.id,
        status: In(['active', 'completed']),
        deletedAt: IsNull(),
      },
      relations: { dietMeals: true, patient: true },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
  }

  async findForPatientAccount(dietId: number, userId: number): Promise<Diets> {
    const patient = await this.patientsRepository.findOne({
      where: { userId, deletedAt: IsNull(), status: 'active' },
      select: { id: true },
    });
    if (!patient) {
      throw new NotFoundException('No hay un expediente activo vinculado.');
    }

    const diet = await this.dietsRepository.findOne({
      where: {
        id: dietId,
        patientId: patient.id,
        status: In(['active', 'completed']),
        deletedAt: IsNull(),
      },
      relations: { dietMeals: true, patient: true },
    });
    if (!diet) {
      throw new NotFoundException('Dieta no encontrada.');
    }
    return diet;
  }

  async findById(
    id: number,
    userId: number,
    permission: PatientPermission = 'reader',
  ): Promise<Diets> {
    const diet = await this.dietsRepository.findOne({
      where: { id, deletedAt: IsNull() },
      relations: { dietMeals: true },
    });

    if (!diet) {
      throw new NotFoundException('Plan alimenticio no encontrado');
    }

    if (diet.patientId === null) {
      await this.patientAccessService.requireProfessionalUser(userId);
    } else {
      await this.patientAccessService.requirePatientPermission(
        diet.patientId,
        userId,
        permission,
      );
    }

    if (
      permission !== 'reader' &&
      diet.status === 'active' &&
      (!diet.editableUntil || diet.editableUntil.getTime() <= Date.now())
    ) {
      throw new BadRequestException(
        'Venció el plazo de edición de esta dieta publicada.',
      );
    }

    return diet;
  }

  async create(dto: CreateDietDto, userId: number): Promise<Diets> {
    await this.patientAccessService.requireProfessionalUser(userId);
    if (dto.patientId != null) {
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
    }

    if (dto.templateId != null) {
      await this.findById(dto.templateId, userId);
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
      status: 'draft',
    });

    return this.dietsRepository.save(diet);
  }

  async update(id: number, dto: UpdateDietDto, userId: number): Promise<Diets> {
    const current = await this.findById(id, userId, 'editor');
    const previousStatus = current.status;
    if (
      current.status === 'active' &&
      (!current.editableUntil || current.editableUntil.getTime() <= Date.now())
    ) {
      throw new BadRequestException(
        'Venció el plazo de edición de esta dieta publicada.',
      );
    }
    const previousValues = {
      name: current.name,
      startDate: current.startDate,
      endDate: current.endDate,
      calories: current.calories,
      objective: current.objective,
      notes: current.notes,
      status: current.status,
    };

    if (dto.patientId != null) {
      if (current.patientId !== null && current.patientId !== dto.patientId) {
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
    } else if (dto.patientId === null && current.patientId !== null) {
      await this.patientAccessService.requirePatientPermission(
        current.patientId,
        userId,
        'owner',
      );
    }

    if (dto.templateId != null) {
      await this.validateTemplate(dto.templateId, id, userId);
    }
    if (current.status === 'draft' && dto.status === 'active') {
      throw new BadRequestException(
        'Usa la operación de guardar plan para validar y activar el borrador.',
      );
    }
    if (current.status === 'draft' && dto.status === 'completed') {
      throw new BadRequestException(
        'No se puede completar una dieta que sigue en borrador.',
      );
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

    return this.dietsRepository.manager.transaction(async (manager) => {
      const saved = await manager.getRepository(Diets).save(current);
      if (previousStatus === 'active') {
        await manager.getRepository(DietChangeAudit).save({
          dietId: id,
          changedByUserId: userId,
          changeType: 'diet_updated',
          previousValues,
          newValues: {
            name: saved.name,
            startDate: saved.startDate,
            endDate: saved.endDate,
            calories: saved.calories,
            objective: saved.objective,
            notes: saved.notes,
            status: saved.status,
          },
        });
      }
      return saved;
    });
  }

  async getDietEditWindowDays(userId: number): Promise<number> {
    await this.patientAccessService.requireProfessionalUser(userId);
    const settings = await this.nutritionistSettingsRepository.findOne({
      where: { nutritionistId: userId },
    });
    if (!settings) {
      throw new NotFoundException(
        'No se encontraron preferencias profesionales.',
      );
    }
    return settings.dietEditWindowDays;
  }

  async updateDietEditWindowDays(
    userId: number,
    days: number,
  ): Promise<{ dietEditWindowDays: number }> {
    await this.patientAccessService.requireProfessionalUser(userId);
    const repository = this.nutritionistSettingsRepository;
    const settings =
      (await repository.findOne({ where: { nutritionistId: userId } })) ??
      repository.create({ nutritionistId: userId, dietEditWindowDays: 7 });
    settings.dietEditWindowDays = days;
    const saved = await repository.save(settings);
    return { dietEditWindowDays: saved.dietEditWindowDays };
  }

  private async validateTemplate(
    templateId: number,
    dietId: number,
    userId: number,
  ): Promise<void> {
    let template = await this.findById(templateId, userId);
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

      template = await this.findById(template.templateId, userId);
    }
  }

  async remove(id: number, userId: number): Promise<void> {
    const diet = await this.findById(id, userId, 'owner');

    await this.dietsRepository.update(diet.id, {
      deletedAt: new Date(),
    });
  }
}
