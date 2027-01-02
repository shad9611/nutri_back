import {
  Body, Controller, Get, Param, ParseIntPipe, Post, Put, Req,
} from '@nestjs/common';
import { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request';
import { RequireVerifiedLicense } from '../../auth/decorators/verified-license.decorator';
import { NutritionConfigService } from './nutrition-config.service';
import { PatientNutritionConfig } from '../entities/patient-nutrition-config.entity';
import { UpdateNutritionConfigDto } from './dto/update-nutrition-config.dto';

@RequireVerifiedLicense()
@Controller('patients/:patientId/nutrition-config')
export class NutritionConfigController {
  constructor(private readonly nutritionConfigService: NutritionConfigService) {}

  @Get()
  findOne(
    @Param('patientId', ParseIntPipe) patientId: number,
    @Req() request: AuthenticatedRequest,
  ): Promise<PatientNutritionConfig> {
    return this.nutritionConfigService.findByPatientId(patientId, request.user);
  }

  @Post()
  create(
    @Param('patientId', ParseIntPipe) patientId: number,
    @Req() request: AuthenticatedRequest,
  ): Promise<PatientNutritionConfig> {
    return this.nutritionConfigService.create(patientId, request.user);
  }

  @Put()
  update(
    @Param('patientId', ParseIntPipe) patientId: number,
    @Body() dto: UpdateNutritionConfigDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<PatientNutritionConfig> {
    return this.nutritionConfigService.update(patientId, dto, request.user);
  }
}
