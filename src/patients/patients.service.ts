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
import { Patient } from './patient.entity';

@Injectable()
export class PatientsService {
  constructor(
    @InjectRepository(Patient)
    private readonly patientsRepository: Repository<Patient>,
  ) {}

  async create(dto: CreatePatientDto): Promise<Patient> {
    const email = dto.email.trim().toLowerCase();
    const { height, weight, ...patientData } = dto;
    const exists = await this.patientsRepository.existsBy({ email });
    if (exists) {
      throw new ConflictException('Ya existe un paciente con este email');
    }

    return this.patientsRepository.save(
      this.patientsRepository.create({
        ...patientData,
        height: height?.toFixed(2) ?? null,
        weight: weight?.toFixed(2) ?? null,
        name: patientData.name.trim(),
        email,
        phone: patientData.phone.trim(),
      }),
    );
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

  async findOne(id: number): Promise<Patient> {
    const patient = await this.patientsRepository.findOneBy({ id });
    if (!patient) throw new NotFoundException('Paciente no encontrado');
    return patient;
  }

  async update(id: number, dto: UpdatePatientDto): Promise<Patient> {
    const patient = await this.findOne(id);
    if (dto.email) {
      const email = dto.email.trim().toLowerCase();
      const exists = await this.patientsRepository.existsBy({ email });
      if (exists && email !== patient.email) {
        throw new ConflictException('Ya existe un paciente con este email');
      }
      dto.email = email;
    }
    if (dto.name) dto.name = dto.name.trim();
    if (dto.phone) dto.phone = dto.phone.trim();

    const { height, weight, ...patientData } = dto;
    if (height !== undefined) patient.height = height.toFixed(2);
    if (weight !== undefined) patient.weight = weight.toFixed(2);
    return this.patientsRepository.save(Object.assign(patient, patientData));
  }

  async remove(id: number): Promise<void> {
    await this.findOne(id);
    await this.patientsRepository.softDelete(id);
  }
}
