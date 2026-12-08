import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Patients } from '../../patients/patient.entity';
import { PatientNutritionConfig } from '../entities/patient-nutrition-config.entity';
import { NutritionConfigController } from './nutrition-config.controller';
import { NutritionConfigService } from './nutrition-config.service';
import { PatientsModule } from '../../patients/patients.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([PatientNutritionConfig, Patients]),
    forwardRef(() => PatientsModule),
  ],
  controllers: [NutritionConfigController],
  providers: [NutritionConfigService],
  exports: [NutritionConfigService],
})
export class NutritionConfigModule {}
