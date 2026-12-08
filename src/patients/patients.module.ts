import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Patients } from './patient.entity';
import {
  PatientAccessController,
  PatientsController,
} from './patients.controller';
import { PatientsService } from './patients.service';
import { PatientProfessionalAccess } from './patient-professional-access.entity';
import { PatientAssignment } from './patient-assignment.entity';
import { PatientAccessService } from './patient-access.service';
import { User } from '../users/user.entity';
import { PasswordResetToken } from '../auth/password-reset-token.entity';
import { PasswordResetMailService } from '../auth/password-reset-mail.service';
import { NutritionConfigModule } from '../clinical/nutrition-config/nutrition-config.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Patients,
      PatientProfessionalAccess,
      PatientAssignment,
      User,
      PasswordResetToken,
    ]),
    forwardRef(() => NutritionConfigModule),
  ],
  controllers: [PatientsController, PatientAccessController],
  providers: [PatientsService, PatientAccessService, PasswordResetMailService],
  exports: [PatientsService, PatientAccessService],
})
export class PatientsModule {}
