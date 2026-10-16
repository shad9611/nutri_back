import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Req,
  UseGuards,
  Put,
} from '@nestjs/common';
import { Request } from 'express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PatientAccessService } from '../../patients/patient-access.service';

import { NutritionConfigService } from './nutrition-config.service';
import { PatientNutritionConfig } from '../entities/patient-nutrition-config.entity';
import { UpdateNutritionConfigDto } from './dto/update-nutrition-config.dto';

@Controller('patients/:patientId/nutrition-config')
@UseGuards(JwtAuthGuard)
@ApiTags('Patient nutrition config')
@ApiBearerAuth()
export class NutritionConfigController {
  constructor(
    private readonly nutritionConfigService: NutritionConfigService,
    private readonly patientAccessService: PatientAccessService,
  ) {}

  @Get()
  async findOne(
    @Param('patientId', ParseIntPipe) patientId: number,
    @Req() request: Request & { user: { id: number } },
  ): Promise<PatientNutritionConfig> {
    await this.patientAccessService.requirePatientPermission(
      patientId,
      request.user.id,
      'reader',
    );
    return this.nutritionConfigService.findByPatientId(patientId);
  }

  @Post()
  async create(
    @Param('patientId', ParseIntPipe) patientId: number,
    @Req() request: Request & { user: { id: number } },
  ): Promise<PatientNutritionConfig> {
    await this.patientAccessService.requirePatientPermission(
      patientId,
      request.user.id,
      'editor',
    );
    return this.nutritionConfigService.create(patientId);
  }

  @Put()
  async update(
    @Param('patientId', ParseIntPipe) patientId: number,
    @Body() dto: UpdateNutritionConfigDto,
    @Req() request: Request & { user: { id: number } },
  ): Promise<PatientNutritionConfig> {
    await this.patientAccessService.requirePatientPermission(
      patientId,
      request.user.id,
      'editor',
    );
    return this.nutritionConfigService.update(patientId, dto);
  }
}
