import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Patients } from './patient.entity';
import {
  PatientAccessController,
  PatientsController,
} from './patients.controller';
import { PatientsService } from './patients.service';
import { NutritionConfigService } from 'src/clinical/nutrition-config/nutrition-config.service';
import { PatientProfessionalAccess } from './patient-professional-access.entity';
import { PatientAccessService } from './patient-access.service';
import { User } from '../users/user.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Patients, PatientProfessionalAccess, User]),
  ],
  controllers: [PatientsController, PatientAccessController],
  providers: [PatientsService, NutritionConfigService, PatientAccessService],
  exports: [PatientsService, PatientAccessService],
})
export class PatientsModule {}
