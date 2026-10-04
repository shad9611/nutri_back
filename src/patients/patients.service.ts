import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreatePatientDto } from './dto/create-patient.dto';
import { ListPatientsQueryDto } from './dto/list-patients-query.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { Patients } from './patient.entity';

@Injectable()
export class PatientsService {
  constructor(
    @InjectRepository(Patients)
    private readonly patientsRepository: Repository<Patients>,
  ) {}

  async create(dto: CreatePatientDto): Promise<Patients> {
    const email = dto.email.trim().toLowerCase();

    const exists = await this.patientsRepository.existsBy({ email });

    if (exists) {
      throw new ConflictException('Ya existe un paciente con este email');
    }

    const patient = this.patientsRepository.create({
      legacyId: null,
      name: dto.name.trim(),
      email,
      phone: dto.phone.trim(),
      age: dto.age,
      gender: dto.gender,

      height: dto.height ?? null,
      weight: dto.weight ?? null,

      objective: dto.objective ?? null,
      medicalHistory: dto.medicalHistory ?? null,
      allergies: dto.allergies ?? null,

      status: dto.status,
      activeDietPlan: dto.activeDietPlan ? 1 : 0,
    });

    return this.patientsRepository.save(patient);
  }

  async findAll(query: ListPatientsQueryDto) {
    const { page, limit, search, status } = query;
    const builder = this.patientsRepository
      .createQueryBuilder('patient')
      .orderBy('patient.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (status) builder.andWhere('patient.status = :status', { status });
    if (search?.trim()) {
      builder.andWhere(
        '(patient.name LIKE :search OR patient.email LIKE :search)',
        {
          search: `%${search.trim()}%`,
        },
      );
    }

    const [items, total] = await builder.getManyAndCount();
    return { items, total, page, limit };
  }

  async findOne(id: number): Promise<Patients> {
    const patient = await this.patientsRepository.findOneBy({ id });
    if (!patient) throw new NotFoundException('Paciente no encontrado');
    return patient;
  }

  async update(id: number, dto: UpdatePatientDto): Promise<Patients> {
    const patient = await this.findOne(id);

    if (dto.email) {
      const email = dto.email.trim().toLowerCase();

      const exists = await this.patientsRepository.existsBy({ email });

      if (exists && email !== patient.email) {
        throw new ConflictException('Ya existe un paciente con este email');
      }

      patient.email = email;
    }

    if (dto.name !== undefined) {
      patient.name = dto.name.trim();
    }

    if (dto.phone !== undefined) {
      patient.phone = dto.phone.trim();
    }

    if (dto.age !== undefined) {
      patient.age = dto.age;
    }

    if (dto.gender !== undefined) {
      patient.gender = dto.gender;
    }

    if (dto.height !== undefined) {
      patient.height = dto.height;
    }

    if (dto.weight !== undefined) {
      patient.weight = dto.weight;
    }

    if (dto.objective !== undefined) {
      patient.objective = dto.objective;
    }

    if (dto.medicalHistory !== undefined) {
      patient.medicalHistory = dto.medicalHistory;
    }

    if (dto.allergies !== undefined) {
      patient.allergies = dto.allergies;
    }

    if (dto.status !== undefined) {
      patient.status = dto.status;
    }

    if (dto.activeDietPlan !== undefined) {
      patient.activeDietPlan = dto.activeDietPlan ? 1 : 0;
    }

    return this.patientsRepository.save(patient);
  }

  async remove(id: number): Promise<void> {
    await this.findOne(id);
    await this.patientsRepository.softDelete(id);
  }
}
