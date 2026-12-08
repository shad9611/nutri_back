import 'reflect-metadata';

import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { Patients } from './patient.entity';
import { PatientAccessService } from './patient-access.service';
import { PatientAssignment } from './patient-assignment.entity';
import { User } from '../users/user.entity';
import { UserRole } from '../users/user.enums';

describe('PatientAccessService', () => {
  const userRepository = {
    findOne: jest.fn(),
  };
  const patientRepository = {
    findOne: jest.fn(),
  };
  const assignmentRepository = {
    findOne: jest.fn(),
  };
  const manager = {
    getRepository: jest.fn((entity: unknown) => {
      if (entity === User) return userRepository;
      if (entity === Patients) return patientRepository;
      if (entity === PatientAssignment) return assignmentRepository;
      throw new Error('Unexpected repository');
    }),
  };
  const dataSource = {
    manager,
  };
  let service: PatientAccessService;

  beforeEach(() => {
    jest.clearAllMocks();
    userRepository.findOne.mockResolvedValue({
      id: 12,
      role: UserRole.NUTRITIONIST,
      status: true,
    });
    patientRepository.findOne.mockResolvedValue({ id: 77 });
    assignmentRepository.findOne.mockResolvedValue({
      patientId: 77,
      nutritionistId: 12,
      status: 'active',
    });
    service = new PatientAccessService(dataSource as DataSource);
  });

  it('authorizes the assigned nutritionist for all professional operations', async () => {
    for (const permission of ['reader', 'editor', 'owner'] as const) {
      await expect(
        service.requirePatientPermission(
          77,
          12,
          permission,
          manager as EntityManager,
        ),
      ).resolves.toMatchObject({
        patientId: 77,
        nutritionistId: 12,
        status: 'active',
      });
    }
  });

  it('hides patients that are not assigned to the professional', async () => {
    assignmentRepository.findOne.mockResolvedValue(null);
    await expect(
      service.requirePatientPermission(
        77,
        12,
        'reader',
        manager as EntityManager,
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects inactive or non-professional users', async () => {
    userRepository.findOne.mockResolvedValue(null);
    await expect(
      service.requirePatientPermission(
        77,
        12,
        'reader',
        manager as EntityManager,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
