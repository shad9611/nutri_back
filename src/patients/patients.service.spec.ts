import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PatientsService } from './patients.service';
import { UserRole } from '../users/user.enums';
import { PatientGender, PatientStatus } from './patient.enums';

describe('PatientsService ownership', () => {
  const nutritionist = { id: 41, role: UserRole.NUTRITIONIST };
  const client = { id: 90, role: UserRole.CLIENT };
  let repository: any;
  let transactionContext: any;
  let nutritionConfigService: any;
  let service: PatientsService;

  beforeEach(() => {
    repository = {
      existsBy: jest.fn().mockResolvedValue(false),
      create: jest.fn((value) => value),
      save: jest.fn(async (value) => ({ id: 700, ...value })),
      findOneBy: jest.fn(),
      softDelete: jest.fn(),
      createQueryBuilder: jest.fn(),
    };
    transactionContext = {
      getRepository: jest.fn().mockReturnValue(repository),
    };
    nutritionConfigService = { create: jest.fn().mockResolvedValue({}) };
    service = new PatientsService(transactionContext, nutritionConfigService);
  });

  it('assigns the authenticated nutritionist as owner on creation', async () => {
    const dto = {
      name: 'Paciente de prueba',
      email: 'TEST@example.com',
      phone: '6671234567',
      age: 30,
      gender: PatientGender.FEMALE,
      status: PatientStatus.ACTIVE,
      activeDietPlan: false,
    } as any;

    const patient = await service.create(dto, nutritionist);

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        nutritionistId: nutritionist.id,
        email: 'test@example.com',
      }),
    );
    expect(patient.nutritionistId).toBe(nutritionist.id);
    expect(nutritionConfigService.create).toHaveBeenCalledWith(700);
  });

  it('does not allow clients to create clinical patients', async () => {
    await expect(
      service.create({} as any, client),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('scopes patient lookup to the authenticated nutritionist', async () => {
    repository.findOneBy.mockResolvedValue(null);

    await expect(service.findOne(700, nutritionist)).rejects.toBeInstanceOf(
      NotFoundException,
    );

    expect(repository.findOneBy).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 700,
        nutritionistId: nutritionist.id,
        deletedAt: expect.any(Object),
      }),
    );
  });

  it('checks duplicate email inside the owner scope', async () => {
    repository.existsBy.mockResolvedValue(true);

    await expect(
      service.create(
        {
          name: 'Paciente',
          email: 'test@example.com',
          phone: '6671234567',
          age: 30,
          gender: PatientGender.FEMALE,
        } as any,
        nutritionist,
      ),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(repository.existsBy).toHaveBeenCalledWith({
      email: 'test@example.com',
      nutritionistId: nutritionist.id,
    });
  });
});
