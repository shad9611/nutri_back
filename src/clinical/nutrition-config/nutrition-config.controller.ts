import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
} from '@nestjs/common';

import { NutritionConfigService } from './nutrition-config.service.js';
import { PatientNutritionConfig } from '../entities/patient-nutrition-config.entity.js';
import { UpdateNutritionConfigDto } from './dto/update-nutrition-config.dto.js';

@Controller('patients/:patientId/nutrition-config')
export class NutritionConfigController {
  constructor(
    private readonly nutritionConfigService: NutritionConfigService,
  ) {}

  @Get()
  findOne(
    @Param('patientId', ParseIntPipe) patientId: number,
  ): Promise<PatientNutritionConfig> {
    return this.nutritionConfigService.findByPatientId(patientId);
  }

  @Post()
  create(
    @Param('patientId', ParseIntPipe) patientId: number,
  ): Promise<PatientNutritionConfig> {
    return this.nutritionConfigService.create(patientId);
  }

  @Put()
  update(
    @Param('patientId', ParseIntPipe) patientId: number,
    @Body() dto: UpdateNutritionConfigDto,
  ): Promise<PatientNutritionConfig> {
    return this.nutritionConfigService.update(patientId, dto);
  }
}
