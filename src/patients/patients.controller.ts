import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';
import { CreatePatientDto } from './dto/create-patient.dto';
import { ListPatientsQueryDto } from './dto/list-patients-query.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { PatientsService } from './patients.service';
import { Patients } from './patient.entity';
import { Transactional } from '../database/transaction/transactional.decorator';
import { PatientAccessService } from './patient-access.service';
import {
  GrantPatientAccessDto,
  TransferPatientOwnershipDto,
} from './dto/grant-patient-access.dto';

class PatientIdParam {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  id!: number;
}

type AuthenticatedRequest = Request & {
  user: {
    id: number;
  };
};

@Controller({ path: 'patients', version: '1' })
@UseGuards(JwtAuthGuard)
@ApiTags('Patients')
@ApiBearerAuth()
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  @Post()
  @Transactional()
  create(
    @Body() dto: CreatePatientDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<Patients> {
    return this.patientsService.create(dto, request.user.id);
  }

  @Get()
  findAll(
    @Query() query: ListPatientsQueryDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.patientsService.findAll(query, request.user.id);
  }

  @Get(':id')
  findOne(
    @Param() { id }: PatientIdParam,
    @Req() request: AuthenticatedRequest,
  ): Promise<Patients> {
    return this.patientsService.findOne(id, request.user.id);
  }

  @Patch(':id')
  update(
    @Param() { id }: PatientIdParam,
    @Body() dto: UpdatePatientDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<Patients> {
    return this.patientsService.update(id, dto, request.user.id);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(
    @Param() { id }: PatientIdParam,
    @Req() request: AuthenticatedRequest,
  ): Promise<void> {
    await this.patientsService.remove(id, request.user.id);
  }

  @Post(':id/account-invitation')
  invitePatientAccount(
    @Param() { id }: PatientIdParam,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.patientsService.invitePatientAccount(id, request.user.id);
  }
}

@Controller({ path: 'patients/:patientId/access', version: '1' })
@UseGuards(JwtAuthGuard)
@ApiTags('Patient access')
@ApiBearerAuth()
export class PatientAccessController {
  constructor(private readonly patientAccessService: PatientAccessService) {}

  @Get()
  list(
    @Param('patientId', ParseIntPipe) patientId: number,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.patientAccessService.listAccess(patientId, request.user.id);
  }

  @Post()
  grant(
    @Param('patientId', ParseIntPipe) patientId: number,
    @Req() request: AuthenticatedRequest,
    @Body() dto: GrantPatientAccessDto,
  ) {
    return this.patientAccessService.grantAccess(
      patientId,
      request.user.id,
      dto,
    );
  }

  @Delete(':professionalUserId')
  revoke(
    @Param('patientId', ParseIntPipe) patientId: number,
    @Param('professionalUserId', ParseIntPipe) professionalUserId: number,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.patientAccessService.revokeAccess(
      patientId,
      request.user.id,
      professionalUserId,
    );
  }

  @Put('owner')
  transferOwnership(
    @Param('patientId', ParseIntPipe) patientId: number,
    @Req() request: AuthenticatedRequest,
    @Body() dto: TransferPatientOwnershipDto,
  ) {
    return this.patientAccessService.transferOwnership(
      patientId,
      request.user.id,
      dto,
    );
  }
}
