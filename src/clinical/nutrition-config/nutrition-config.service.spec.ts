import { BadRequestException, NotFoundException } from '@nestjs/common';

import { TransactionContext } from '../../database/transaction/transaction-context.service';
import { Patients } from '../../patients/patient.entity';
import { PatientNutritionConfig } from '../entities/patient-nutrition-config.entity';
import { UpdateNutritionConfigDto } from './dto/update-nutrition-config.dto';
import { NutritionConfigService } from './nutrition-config.service';

describe('NutritionConfigService', () => {
  let service: NutritionConfigService;
  let patientRepository: {
    findOne: jest.Mock;
  };
  let configRepository: {
    findOne: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
    merge: jest.Mock;
  };
  let transactionContext: {
    getRepository: jest.Mock;
  };

  beforeEach(() => {
    patientRepository = {
      findOne: jest.fn(),
    };
    configRepository = {
      findOne: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      merge: jest.fn(),
    };
    transactionContext = {
      getRepository: jest.fn((entity: unknown) =>
        entity === Patients ? patientRepository : configRepository,
      ),
    };
    service = new NutritionConfigService(
      transactionContext as unknown as TransactionContext,
    );
  });

  it('creates a nutrition config for an existing patient', async () => {
    const patient = { id: 1 } as Patients;
    const config = { patientId: 1 } as PatientNutritionConfig;
    patientRepository.findOne.mockResolvedValue(patient);
    configRepository.findOne.mockResolvedValue(null);
    configRepository.create.mockReturnValue(config);
    configRepository.save.mockResolvedValue(config);

    await expect(service.create(1)).resolves.toBe(config);
    expect(configRepository.create).toHaveBeenCalledWith({ patientId: 1 });
    expect(configRepository.save).toHaveBeenCalledWith(config);
  });

  it('rejects config creation for a missing patient', async () => {
    patientRepository.findOne.mockResolvedValue(null);

    await expect(service.create(404)).rejects.toThrow(NotFoundException);
    expect(configRepository.save).not.toHaveBeenCalled();
  });

  it('reports a missing nutrition config', async () => {
    configRepository.findOne.mockResolvedValue(null);

    await expect(service.findByPatientId(1)).rejects.toThrow(NotFoundException);
  });

  it('rejects macro percentages that do not sum to 100', async () => {
    configRepository.findOne.mockResolvedValue({ patientId: 1 });
    const dto = {
      proteinPercentage: 20,
      carbohydratePercentage: 50,
      fatPercentage: 20,
    } as UpdateNutritionConfigDto;

    await expect(service.update(1, dto)).rejects.toThrow(BadRequestException);
    expect(configRepository.save).not.toHaveBeenCalled();
  });

  it('updates config when macro percentages sum to 100', async () => {
    const config = { patientId: 1 } as PatientNutritionConfig;
    const dto = {
      proteinPercentage: 20,
      carbohydratePercentage: 50,
      fatPercentage: 30,
    } as UpdateNutritionConfigDto;
    configRepository.findOne.mockResolvedValue(config);
    configRepository.save.mockResolvedValue(config);

    await expect(service.update(1, dto)).resolves.toBe(config);
    expect(configRepository.merge).toHaveBeenCalledWith(config, dto);
    expect(configRepository.save).toHaveBeenCalledWith(config);
  });

  it('reports when updating a missing config', async () => {
    configRepository.findOne.mockResolvedValue(null);

    await expect(
      service.update(1, {} as UpdateNutritionConfigDto),
    ).rejects.toThrow(NotFoundException);
  });
});
