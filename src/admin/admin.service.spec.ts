import { ConflictException, NotFoundException } from '@nestjs/common';
import { AdminService } from './admin.service';
import { ProfessionalLicenseStatus, UserRole } from '../users/user.enums';

describe('AdminService professional license review', () => {
  let repository: any;
  let service: AdminService;

  beforeEach(() => {
    repository = {
      find: jest.fn().mockResolvedValue([]),
      findOne: jest.fn(),
      save: jest.fn(async (user) => user),
    };
    service = new AdminService(repository);
  });

  it('records reviewer, decision, timestamp and note', async () => {
    const user = {
      id: 20,
      name: 'Nutriólogo',
      email: 'nutritionist@example.com',
      role: UserRole.NUTRITIONIST,
      professionalLicense: '12345678',
      professionalLicenseStatus: ProfessionalLicenseStatus.PENDING,
    };
    repository.findOne.mockResolvedValue(user);

    const result = await service.reviewProfessionalLicense(20, 3, {
      status: ProfessionalLicenseStatus.VERIFIED,
      note: 'Documento validado',
    });

    expect(user.professionalLicenseStatus).toBe(ProfessionalLicenseStatus.VERIFIED);
    expect(user.licenseReviewNote).toBe('Documento validado');
    expect(user.licenseReviewedBy).toBe(3);
    expect(user.licenseReviewedAt).toBeInstanceOf(Date);
    expect(result.licenseReviewNote).toBe('Documento validado');
  });

  it('does not review a request that is no longer pending', async () => {
    repository.findOne.mockResolvedValue({
      id: 20,
      role: UserRole.NUTRITIONIST,
      professionalLicense: '12345678',
      professionalLicenseStatus: ProfessionalLicenseStatus.VERIFIED,
    });

    await expect(
      service.reviewProfessionalLicense(20, 3, {
        status: ProfessionalLicenseStatus.REJECTED,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('does not review a user without a professional license', async () => {
    repository.findOne.mockResolvedValue({
      id: 20,
      role: UserRole.NUTRITIONIST,
      professionalLicense: null,
      professionalLicenseStatus: null,
    });

    await expect(
      service.reviewProfessionalLicense(20, 3, {
        status: ProfessionalLicenseStatus.REJECTED,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
