import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, EntityManager, IsNull } from 'typeorm';
import { Patients } from './patient.entity';
import { PatientPermission } from './patient-professional-access.entity';
import { PatientAssignment } from './patient-assignment.entity';
import { User } from '../users/user.entity';
import { UserRole } from '../users/user.enums';
import {
  GrantPatientAccessDto,
  TransferPatientOwnershipDto,
} from './dto/grant-patient-access.dto';

@Injectable()
export class PatientAccessService {
  constructor(private readonly dataSource: DataSource) {}

  async requirePatientPermission(
    patientId: number,
    userId: number,
    _required: PatientPermission,
    manager: EntityManager = this.dataSource.manager,
  ): Promise<PatientAssignment> {
    await this.requireProfessionalUser(userId, manager);
    const patient = await manager.getRepository(Patients).findOne({
      where: { id: patientId, deletedAt: IsNull() },
      select: { id: true },
    });
    if (!patient) {
      throw new NotFoundException('Paciente no encontrado.');
    }

    const assignment = await manager.getRepository(PatientAssignment).findOne({
      where: { patientId, nutritionistId: userId, status: 'active' },
    });
    if (!assignment) {
      throw new NotFoundException('Paciente no encontrado.');
    }
    return assignment;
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
      `SELECT assignment.patient_id AS patientId
       FROM patient_assignments assignment
       INNER JOIN patients patient ON patient.id = assignment.patient_id
       WHERE assignment.nutritionist_id = ?
         AND assignment.status = 'active'
         AND patient.deleted_at IS NULL`,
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
        assignment.nutritionist_id AS professionalUserId,
        professional.name AS name,
        professional.email AS email,
        'owner' AS permission,
        assignment.nutritionist_id AS grantedByUserId,
        assignment.assigned_at AS createdAt
       FROM patient_assignments assignment
       INNER JOIN users professional ON professional.id = assignment.nutritionist_id
       WHERE assignment.patient_id = ? AND assignment.status = 'active'`,
      [patientId],
    );
  }

  async grantAccess(
    patientId: number,
    ownerUserId: number,
    dto: GrantPatientAccessDto,
  ): Promise<PatientAssignment> {
    await this.requirePatientPermission(patientId, ownerUserId, 'owner');
    void dto;
    throw new BadRequestException(
      'Usa la operación de reasignación para cambiar al nutriólogo asignado.',
    );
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
      const repository = manager.getRepository(PatientAssignment);
      const assignment = await repository.findOne({
        where: {
          patientId,
          nutritionistId: professionalUserId,
          status: 'active',
        },
      });
      if (!assignment) {
        throw new NotFoundException('Asignación profesional no encontrada.');
      }
      assignment.status = 'ended';
      assignment.endedAt = new Date();
      await repository.save(assignment);
    });
  }

  async transferOwnership(
    patientId: number,
    ownerUserId: number,
    dto: TransferPatientOwnershipDto,
  ): Promise<PatientAssignment> {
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

      const repository = manager.getRepository(PatientAssignment);
      const currentAssignment = await repository.findOneOrFail({
        where: { patientId, nutritionistId: ownerUserId, status: 'active' },
      });
      currentAssignment.status = 'ended';
      currentAssignment.endedAt = new Date();
      await repository.save(currentAssignment);
      return repository.save(
        repository.create({
          patientId,
          nutritionistId: dto.professionalUserId,
          status: 'active',
          assignedAt: new Date(),
          endedAt: null,
        }),
      );
    });
  }

  async createOwnerAccess(
    patientId: number,
    userId: number,
    manager: EntityManager,
  ): Promise<PatientAssignment> {
    await this.requireProfessionalUser(userId, manager);
    const repository = manager.getRepository(PatientAssignment);
    return repository.save(
      repository.create({
        patientId,
        nutritionistId: userId,
        status: 'active',
        assignedAt: new Date(),
        endedAt: null,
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
