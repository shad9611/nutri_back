import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, EntityManager, IsNull } from 'typeorm';
import { Patients } from './patient.entity';
import {
  PatientProfessionalAccess,
  PatientPermission,
} from './patient-professional-access.entity';
import { User } from '../users/user.entity';
import { UserRole } from '../users/user.enums';
import {
  GrantPatientAccessDto,
  TransferPatientOwnershipDto,
} from './dto/grant-patient-access.dto';

const permissionRank: Record<PatientPermission, number> = {
  reader: 1,
  editor: 2,
  owner: 3,
};

@Injectable()
export class PatientAccessService {
  constructor(private readonly dataSource: DataSource) {}

  async requirePatientPermission(
    patientId: number,
    userId: number,
    required: PatientPermission,
    manager: EntityManager = this.dataSource.manager,
  ): Promise<PatientProfessionalAccess> {
    await this.requireProfessionalUser(userId, manager);
    const patient = await manager.getRepository(Patients).findOne({
      where: { id: patientId, deletedAt: IsNull() },
      select: { id: true },
    });
    if (!patient) {
      throw new NotFoundException('Paciente no encontrado.');
    }

    const access = await manager
      .getRepository(PatientProfessionalAccess)
      .findOne({ where: { patientId, professionalUserId: userId } });
    if (!access) {
      throw new NotFoundException('Paciente no encontrado.');
    }
    if (permissionRank[access.permission] < permissionRank[required]) {
      throw new ForbiddenException(
        'No tienes permisos suficientes para esta acción.',
      );
    }
    return access;
  }

  async requireProfessionalUser(
    userId: number,
    manager: EntityManager = this.dataSource.manager,
  ): Promise<User> {
    const user = await manager.getRepository(User).findOne({
      where: {
        id: userId,
        role: UserRole.NUTRITIONIST,
        status: true,
        deletedAt: IsNull(),
      },
      select: { id: true, role: true, status: true },
    });
    if (!user) {
      throw new ForbiddenException(
        'Solo un profesional activo puede administrar pacientes.',
      );
    }
    return user;
  }

  async accessiblePatientIds(userId: number): Promise<number[]> {
    await this.requireProfessionalUser(userId);
    const rows = await this.dataSource.query<{ patientId: number | string }[]>(
      `SELECT access.patient_id AS patientId
       FROM patient_professional_access access
       INNER JOIN patients patient ON patient.id = access.patient_id
       WHERE access.professional_user_id = ? AND patient.deleted_at IS NULL`,
      [userId],
    );
    return rows.map((row) => Number(row.patientId));
  }

  async listAccess(
    patientId: number,
    ownerUserId: number,
  ): Promise<Record<string, unknown>[]> {
    await this.requirePatientPermission(patientId, ownerUserId, 'owner');
    return this.dataSource.query(
      `SELECT
        access.professional_user_id AS professionalUserId,
        professional.name AS name,
        professional.email AS email,
        access.permission AS permission,
        access.granted_by_user_id AS grantedByUserId,
        access.created_at AS createdAt
       FROM patient_professional_access access
       INNER JOIN users professional ON professional.id = access.professional_user_id
       WHERE access.patient_id = ?
       ORDER BY access.permission DESC, professional.name ASC`,
      [patientId],
    );
  }

  async grantAccess(
    patientId: number,
    ownerUserId: number,
    dto: GrantPatientAccessDto,
  ): Promise<PatientProfessionalAccess> {
    return this.dataSource.transaction(async (manager) => {
      await this.lockPatient(patientId, manager);
      await this.requirePatientPermission(
        patientId,
        ownerUserId,
        'owner',
        manager,
      );
      await this.requireProfessionalUser(dto.professionalUserId, manager);

      if (dto.professionalUserId === ownerUserId) {
        throw new BadRequestException(
          'El propietario actual no puede cambiar su propio permiso.',
        );
      }

      const repository = manager.getRepository(PatientProfessionalAccess);
      const current = await repository.findOne({
        where: { patientId, professionalUserId: dto.professionalUserId },
      });
      if (current?.permission === 'owner') {
        throw new BadRequestException(
          'No se puede reemplazar el propietario de un paciente con esta operación.',
        );
      }
      const access = repository.create({
        patientId,
        professionalUserId: dto.professionalUserId,
        permission: dto.permission,
        grantedByUserId: ownerUserId,
      });
      return repository.save(access);
    });
  }

  async revokeAccess(
    patientId: number,
    ownerUserId: number,
    professionalUserId: number,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await this.lockPatient(patientId, manager);
      await this.requirePatientPermission(
        patientId,
        ownerUserId,
        'owner',
        manager,
      );
      const repository = manager.getRepository(PatientProfessionalAccess);
      const access = await repository.findOne({
        where: { patientId, professionalUserId },
      });
      if (!access) {
        throw new NotFoundException('Acceso profesional no encontrado.');
      }
      if (access.permission === 'owner') {
        throw new BadRequestException(
          'El propietario no puede revocarse; transfiere primero la propiedad.',
        );
      }
      await repository.delete({ patientId, professionalUserId });
    });
  }

  async transferOwnership(
    patientId: number,
    ownerUserId: number,
    dto: TransferPatientOwnershipDto,
  ): Promise<PatientProfessionalAccess> {
    return this.dataSource.transaction(async (manager) => {
      await this.lockPatient(patientId, manager);
      await this.requirePatientPermission(
        patientId,
        ownerUserId,
        'owner',
        manager,
      );
      await this.requireProfessionalUser(dto.professionalUserId, manager);
      if (dto.professionalUserId === ownerUserId) {
        throw new BadRequestException(
          'El nuevo propietario debe ser otro profesional.',
        );
      }

      const repository = manager.getRepository(PatientProfessionalAccess);
      const currentOwner = await repository.findOneOrFail({
        where: { patientId, professionalUserId: ownerUserId },
      });
      const nextOwner =
        (await repository.findOne({
          where: { patientId, professionalUserId: dto.professionalUserId },
        })) ??
        repository.create({
          patientId,
          professionalUserId: dto.professionalUserId,
          permission: 'reader',
          grantedByUserId: ownerUserId,
        });

      currentOwner.permission = 'editor';
      currentOwner.grantedByUserId = ownerUserId;
      await repository.save(currentOwner);

      nextOwner.permission = 'owner';
      nextOwner.grantedByUserId = ownerUserId;
      return repository.save(nextOwner);
    });
  }

  async createOwnerAccess(
    patientId: number,
    userId: number,
    manager: EntityManager,
  ): Promise<PatientProfessionalAccess> {
    await this.requireProfessionalUser(userId, manager);
    const repository = manager.getRepository(PatientProfessionalAccess);
    return repository.save(
      repository.create({
        patientId,
        professionalUserId: userId,
        permission: 'owner',
        grantedByUserId: userId,
      }),
    );
  }

  private async lockPatient(
    patientId: number,
    manager: EntityManager,
  ): Promise<void> {
    const rows = await manager.query<{ id: number }[]>(
      `SELECT id FROM patients
       WHERE id = ? AND deleted_at IS NULL
       FOR UPDATE`,
      [patientId],
    );
    if (rows.length === 0) {
      throw new NotFoundException('Paciente no encontrado.');
    }
  }
}
