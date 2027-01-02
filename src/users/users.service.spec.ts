import { UsersService } from './users.service';
import { ProfessionalLicenseStatus, UserRole } from './user.enums';

describe('UsersService professional license verification', () => {
  let repository: any;
  let service: UsersService;

  beforeEach(() => {
    repository = {
      findOne: jest.fn(),
      save: jest.fn(async (user) => user),
    };
    service = new UsersService(repository, {} as any);
  });

  it('invalidates a previous verification when the license changes', async () => {
    const user = {
      id: 14,
      role: UserRole.NUTRITIONIST,
      professionalLicense: 'OLD-123',
      professionalLicenseStatus: ProfessionalLicenseStatus.VERIFIED,
    };
    repository.findOne
      .mockResolvedValueOnce(user)
      .mockResolvedValueOnce(null);

    await service.updateProfile(14, { professionalLicense: 'NEW-456' });

    expect(user.professionalLicense).toBe('NEW-456');
    expect(user.professionalLicenseStatus).toBe(ProfessionalLicenseStatus.PENDING);
    expect(repository.save).toHaveBeenCalledWith(user);
  });

  it('invalidates verification when the legal name changes', async () => {
    const user = {
      id: 14,
      role: UserRole.NUTRITIONIST,
      name: 'Nombre anterior',
      professionalLicense: 'OLD-123',
      professionalLicenseStatus: ProfessionalLicenseStatus.VERIFIED,
    };
    repository.findOne.mockResolvedValueOnce(user);

    await service.updateProfile(14, { name: 'Nombre actualizado' });

    expect(user.name).toBe('Nombre actualizado');
    expect(user.professionalLicenseStatus).toBe(ProfessionalLicenseStatus.PENDING);
  });

  it('clears verification when the professional license is removed', async () => {
    const user = {
      id: 14,
      role: UserRole.NUTRITIONIST,
      professionalLicense: 'OLD-123',
      professionalLicenseStatus: ProfessionalLicenseStatus.VERIFIED,
    };
    repository.findOne.mockResolvedValueOnce(user);

    await service.updateProfile(14, { professionalLicense: null });

    expect(user.professionalLicense).toBeNull();
    expect(user.professionalLicenseStatus).toBeNull();
  });
});
