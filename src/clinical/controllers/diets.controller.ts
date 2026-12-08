import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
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
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';

import { DietsService } from '../services/diets.service';
import { CreateDietDto } from '../dto/create-diet.dto';
import { UpdateDietDto } from '../dto/update-diet.dto';
import { UpdateDietEditWindowDto } from '../dto/update-diet-edit-window.dto';

@Controller({ path: 'diets', version: '1' })
@UseGuards(JwtAuthGuard)
@ApiTags('Diets')
@ApiBearerAuth()
export class DietsController {
  constructor(private readonly dietsService: DietsService) {}

  @Get()
  findAll(
    @Req() request: Request & { user: { id: number } },
    @Query('patientId', new ParseIntPipe({ optional: true }))
    patientId?: number,
  ) {
    return this.dietsService.list(patientId, request.user.id);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.dietsService.findById(id, request.user.id);
  }

  @Post()
  create(
    @Body() dto: CreateDietDto,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.dietsService.create(dto, request.user.id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateDietDto,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.dietsService.update(id, dto, request.user.id);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.dietsService.remove(id, request.user.id);
  }
}

@Controller({ path: 'patients/me/diets', version: '1' })
@UseGuards(JwtAuthGuard)
@ApiTags('Patient diets')
@ApiBearerAuth()
export class PatientDietsController {
  constructor(private readonly dietsService: DietsService) {}

  @Get()
  list(@Req() request: Request & { user: { id: number; role: string } }) {
    this.requirePatientRole(request.user.role);
    return this.dietsService.listForPatientAccount(request.user.id);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: Request & { user: { id: number; role: string } },
  ) {
    this.requirePatientRole(request.user.role);
    return this.dietsService.findForPatientAccount(id, request.user.id);
  }

  private requirePatientRole(role: string): void {
    if (role !== 'client') {
      throw new ForbiddenException(
        'Esta ruta está reservada para la cuenta vinculada del paciente.',
      );
    }
  }
}

@Controller({ path: 'nutritionist/settings/diet-edit-window', version: '1' })
@UseGuards(JwtAuthGuard)
@ApiTags('Nutritionist settings')
@ApiBearerAuth()
export class DietEditWindowController {
  constructor(private readonly dietsService: DietsService) {}

  @Get()
  async get(@Req() request: Request & { user: { id: number } }) {
    const dietEditWindowDays = await this.dietsService.getDietEditWindowDays(
      request.user.id,
    );
    return { dietEditWindowDays };
  }

  @Put()
  update(
    @Req() request: Request & { user: { id: number } },
    @Body() dto: UpdateDietEditWindowDto,
  ) {
    return this.dietsService.updateDietEditWindowDays(
      request.user.id,
      dto.dietEditWindowDays,
    );
  }
}
