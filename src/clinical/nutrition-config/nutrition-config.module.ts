import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Patients } from '../../patients/patient.entity.js';
import { PatientNutritionConfig } from '../entities/patient-nutrition-config.entity.js';
import { NutritionConfigController } from './nutrition-config.controller.js';
import { NutritionConfigService } from './nutrition-config.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([PatientNutritionConfig, Patients])],
  controllers: [NutritionConfigController],
  providers: [NutritionConfigService],
  exports: [NutritionConfigService],
})
export class NutritionConfigModule {}
