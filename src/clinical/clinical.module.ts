import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ClinicalController } from './clinical.controller';
import { ClinicalService } from './clinical.service';
import { DietMeals } from './entities/diet-meal.entity';
import { Diets } from './entities/diet.entity';
import { MealHistory } from './entities/meal-history.entity';
import { ProgressRecords } from './entities/progress-record.entity';
import { HtmlToPdfService } from '../common/pdf/html-to-pdf.service';
import { MealHistoryChanges } from './entities/meal-history-change.entity';
import { PatientNutritionConfig } from './entities/patient-nutrition-config.entity';
import { Patients } from '../patients/patient.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Diets,
      DietMeals,
      MealHistory,
      MealHistoryChanges,
      ProgressRecords,
      PatientNutritionConfig,
      Patients,
    ]),
  ],
  controllers: [ClinicalController],
  providers: [ClinicalService, HtmlToPdfService],
})
export class ClinicalModule {}
