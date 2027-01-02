import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { UserRole } from '../../users/user.enums';
import { ProgressRecordService } from './progress-record.service';

describe('ProgressRecordService ownership', () => {
  const actor = { id: 12, role: UserRole.NUTRITIONIST };
  let query: any;
  let recordsRepository: any;
  let patientsRepository: any;
  let service: ProgressRecordService;

  beforeEach(() => {
    query = {
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      innerJoin: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([]),
      getOne: jest.fn().mockResolvedValue(null),
    };
    recordsRepository = {
      createQueryBuilder: jest.fn().mockReturnValue(query),
      create: jest.fn((value) => value),
      save: jest.fn(),
      update: jest.fn(),
    };
    patientsRepository = {
      findOne: jest.fn().mockResolvedValue(null),
    };
    service = new ProgressRecordService(recordsRepository, patientsRepository);
  });

  it('filters list queries by the authenticated nutritionist', async () => {
    await service.findAll(undefined, actor);

    expect(query.innerJoin).toHaveBeenCalledWith('record.patient', 'patient');
    expect(query.andWhere).toHaveBeenCalledWith(
      'patient.nutritionistId = :nutritionistId',
      { nutritionistId: actor.id },
    );
  });

  it('returns not found for a record outside the owner scope', async () => {
    await expect(service.findOne(900, actor)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(query.andWhere).toHaveBeenCalledWith(
      'patient.nutritionistId = :nutritionistId',
      { nutritionistId: actor.id },
    );
  });

  it('does not create a record for a patient owned by another nutritionist', async () => {
    await expect(
      service.create({ patientId: 700 } as any, actor),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(patientsRepository.findOne).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: 700,
          nutritionistId: actor.id,
        }),
      }),
    );
    expect(recordsRepository.save).not.toHaveBeenCalled();
  });

  it('rejects clients from clinical progress endpoints', async () => {
    await expect(
      service.findAll(undefined, { id: 88, role: UserRole.CLIENT }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
