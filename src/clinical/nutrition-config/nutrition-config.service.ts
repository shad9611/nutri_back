import { Injectable, NotFoundException } from '@nestjs/common';

import { Patients } from '../../patients/patient.entity';
import { PatientNutritionConfig } from '../entities/patient-nutrition-config.entity';
import { TransactionContext } from '../../database/transaction/transaction-context.service';
import { UpdateNutritionConfigDto } from './dto/update-nutrition-config.dto';

@Injectable()
export class NutritionConfigService {
  constructor(private readonly transactionContext: TransactionContext) {}

  async findByPatientId(patientId: number): Promise<PatientNutritionConfig> {
    const repository = this.transactionContext.getRepository(
      PatientNutritionConfig,
    );

    const config = await repository.findOne({
      where: { patient: { id: patientId } },
    });

    if (!config) {
      throw new NotFoundException(
        'No existe configuración nutricional para este paciente.',
      );
    }

    return config;
  }

  async create(patientId: number): Promise<PatientNutritionConfig> {
    const patientsRepository = this.transactionContext.getRepository(Patients);

    const nutritionConfigRepository = this.transactionContext.getRepository(
      PatientNutritionConfig,
    );

    const patient = await patientsRepository.findOne({
      where: { id: patientId },
    });

    if (!patient) {
      throw new NotFoundException('Paciente no encontrado.');
    }

    const existing = await nutritionConfigRepository.findOne({
      where: { patient: { id: patientId } },
    });

    if (existing) {
      return existing;
    }

    const config = nutritionConfigRepository.create({
      patient: { id: patientId },
    });

    return nutritionConfigRepository.save(config);
  }

  async update(
    patientId: number,
    dto: UpdateNutritionConfigDto,
  ): Promise<PatientNutritionConfig> {
    const repository = this.transactionContext.getRepository(
      PatientNutritionConfig,
    );

    const config = await repository.findOne({
      where: { patient: { id: patientId } },
    });

    if (!config) {
      throw new NotFoundException(
        'No existe configuración nutricional para este paciente.',
      );
    }

    const isMacroValid =
      dto.proteinPercentage + dto.carbohydratePercentage + dto.fatPercentage ===
      100;

    if (!isMacroValid) {
      throw new NotFoundException(
        'La suma de los porcentajes de proteína, carbohidratos y grasas debe ser igual a 100.',
      );
    }

    repository.merge(config, dto);

    return repository.save(config);
  }
}
