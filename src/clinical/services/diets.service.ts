import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { AuthenticatedUser } from '../../auth/interfaces/authenticated-request';
import { UserRole } from '../../users/user.enums';
import { Patients } from '../../patients/patient.entity';
import { CreateDietDto } from '../dto/create-diet.dto';
import { UpdateDietDto } from '../dto/update-diet.dto';
import { Diets } from '../entities/diet.entity';

@Injectable()
export class DietsService {
  constructor(
    @InjectRepository(Diets)
    private readonly dietsRepository: Repository<Diets>,
    @InjectRepository(Patients)
    private readonly patientsRepository: Repository<Patients>,
  ) {}

  async list(patientId: number | undefined, actor: AuthenticatedUser) {
    this.assertClinicalRole(actor);
    const query = this.dietsRepository.createQueryBuilder('diet')
      .leftJoinAndSelect('diet.dietMeals', 'dietMeals')
      .where('diet.deletedAt IS NULL')
      .orderBy('diet.id', 'DESC');
    if (actor.role !== UserRole.ADMIN) {
      query.innerJoin('diet.patient', 'patient')
        .andWhere('patient.deletedAt IS NULL')
        .andWhere('patient.nutritionistId = :nutritionistId', { nutritionistId: actor.id });
    }
    if (patientId !== undefined) query.andWhere('diet.patientId = :patientId', { patientId });
    return query.getMany();
  }

  async findById(id: number, actor: AuthenticatedUser): Promise<Diets> {
    this.assertClinicalRole(actor);
    const query = this.dietsRepository.createQueryBuilder('diet')
      .leftJoinAndSelect('diet.dietMeals', 'dietMeals')
      .where('diet.id = :id', { id })
      .andWhere('diet.deletedAt IS NULL');
    if (actor.role !== UserRole.ADMIN) {
      query.innerJoin('diet.patient', 'patient')
        .andWhere('patient.deletedAt IS NULL')
        .andWhere('patient.nutritionistId = :nutritionistId', { nutritionistId: actor.id });
    }
    const diet = await query.getOne();
    if (!diet) throw new NotFoundException('Plan alimenticio no encontrado');
    return diet;
  }

  async create(dto: CreateDietDto, actor: AuthenticatedUser): Promise<Diets> {
    this.assertClinicalRole(actor);
    if (dto.patientId == null && actor.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Un nutriólogo solo puede crear planes asociados a sus pacientes');
    }
    if (dto.patientId != null) await this.assertPatientAccess(dto.patientId, actor);
    if (dto.templateId != null) await this.findById(dto.templateId, actor);

    const diet = this.dietsRepository.create({
      patientId: dto.patientId ?? null,
      templateId: dto.templateId ?? null,
      name: dto.name,
      startDate: new Date(dto.startDate),
      endDate: dto.endDate ? new Date(dto.endDate) : null,
      calories: dto.calories,
      objective: dto.objective ?? null,
      notes: dto.notes ?? null,
      status: dto.status ?? 'active',
    });
    return this.dietsRepository.save(diet);
  }

  async update(id: number, dto: UpdateDietDto, actor: AuthenticatedUser) {
    const current = await this.findById(id, actor);
    if (dto.patientId !== undefined) {
      if (dto.patientId == null && actor.role !== UserRole.ADMIN) {
        throw new ForbiddenException('No puedes desvincular un plan de su paciente');
      }
      if (dto.patientId != null) await this.assertPatientAccess(dto.patientId, actor);
      current.patientId = dto.patientId;
    }
    if (dto.templateId != null) await this.validateTemplate(dto.templateId, id, actor);
    Object.assign(current, {
      ...(dto.templateId !== undefined && { templateId: dto.templateId }),
      ...(dto.name !== undefined && { name: dto.name }),
      ...(dto.startDate !== undefined && { startDate: new Date(dto.startDate) }),
      ...(dto.endDate !== undefined && { endDate: dto.endDate ? new Date(dto.endDate) : null }),
      ...(dto.calories !== undefined && { calories: dto.calories }),
      ...(dto.objective !== undefined && { objective: dto.objective }),
      ...(dto.notes !== undefined && { notes: dto.notes }),
      ...(dto.status !== undefined && { status: dto.status }),
    });
    return this.dietsRepository.save(current);
  }

  private async validateTemplate(templateId: number, dietId: number, actor: AuthenticatedUser) {
    let template = await this.findById(templateId, actor);
    const visited = new Set<number>();
    while (true) {
      if (template.id === dietId || visited.has(template.id)) {
        throw new BadRequestException('La plantilla seleccionada genera una referencia circular');
      }
      visited.add(template.id);
      if (template.templateId == null) return;
      template = await this.findById(template.templateId, actor);
    }
  }

  async remove(id: number, actor: AuthenticatedUser): Promise<void> {
    const diet = await this.findById(id, actor);
    await this.dietsRepository.update(diet.id, { deletedAt: new Date() });
  }

  private async assertPatientAccess(patientId: number, actor: AuthenticatedUser) {
    const where = actor.role === UserRole.ADMIN
      ? { id: patientId, deletedAt: IsNull() }
      : { id: patientId, nutritionistId: actor.id, deletedAt: IsNull() };
    const patient = await this.patientsRepository.findOne({ where });
    if (!patient) throw new NotFoundException('Paciente no encontrado');
  }

  private assertClinicalRole(actor: AuthenticatedUser) {
    if (actor.role !== UserRole.NUTRITIONIST && actor.role !== UserRole.ADMIN) {
      throw new ForbiddenException('No tienes permisos para acceder a recursos clínicos');
    }
  }
}
