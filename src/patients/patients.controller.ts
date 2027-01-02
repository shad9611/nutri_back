import { RequireVerifiedLicense } from '../auth/decorators/verified-license.decorator';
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
  Req,
  UseInterceptors,
} from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';
import { Request } from 'express';
import { CreatePatientDto } from './dto/create-patient.dto';
import { ListPatientsQueryDto } from './dto/list-patients-query.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { PatientActor, PatientsService } from './patients.service';
import { Patients } from './patient.entity';
import { TransactionInterceptor } from 'src/database/transaction/transaction.interceptor';

interface AuthenticatedRequest extends Request {
  user: PatientActor;
}

class PatientIdParam {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  id!: number;
}

export const Transactional = () => UseInterceptors(TransactionInterceptor);

@RequireVerifiedLicense()
@Controller({ path: 'patients', version: '1' })
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  @Post()
  @Transactional()
  create(
    @Body() dto: CreatePatientDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<Patients> {
    return this.patientsService.create(dto, request.user);
  }

  @Get()
  findAll(
    @Query() query: ListPatientsQueryDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.patientsService.findAll(query, request.user);
  }

  @Get(':id')
  findOne(
    @Param() { id }: PatientIdParam,
    @Req() request: AuthenticatedRequest,
  ): Promise<Patients> {
    return this.patientsService.findOne(id, request.user);
  }

  @Patch(':id')
  update(
    @Param() { id }: PatientIdParam,
    @Body() dto: UpdatePatientDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<Patients> {
    return this.patientsService.update(id, dto, request.user);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(
    @Param() { id }: PatientIdParam,
    @Req() request: AuthenticatedRequest,
  ): Promise<void> {
    await this.patientsService.remove(id, request.user);
  }
}
