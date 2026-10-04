import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseInterceptors,
} from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';
import { CreatePatientDto } from './dto/create-patient.dto';
import { ListPatientsQueryDto } from './dto/list-patients-query.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { PatientsService } from './patients.service';
import { Patients } from './patient.entity';
import { TransactionInterceptor } from 'src/database/transaction/transaction.interceptor';

class PatientIdParam {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  id!: number;
}

export const Transactional = () => UseInterceptors(TransactionInterceptor);

@Controller({ path: 'patients', version: '1' })
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  @Post()
  @Transactional()
  create(@Body() dto: CreatePatientDto): Promise<Patients> {
    return this.patientsService.create(dto);
  }

  @Get()
  findAll(@Query() query: ListPatientsQueryDto) {
    return this.patientsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param() { id }: PatientIdParam): Promise<Patients> {
    return this.patientsService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param() { id }: PatientIdParam,
    @Body() dto: UpdatePatientDto,
  ): Promise<Patients> {
    return this.patientsService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Param() { id }: PatientIdParam): Promise<void> {
    await this.patientsService.remove(id);
  }
}
