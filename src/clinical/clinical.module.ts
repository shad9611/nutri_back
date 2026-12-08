import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { PatientsModule } from '../patients/patients.module';

import { Diets } from './entities/diet.entity';
import { DietMeals } from './entities/diet-meal.entity';
import { MealHistory } from './entities/meal-history.entity';
import { MealHistoryChanges } from './entities/meal-history-change.entity';
import { ProgressRecords } from './entities/progress-record.entity';
import { Patients } from '../patients/patient.entity';
import { NutritionistSettings } from '../patients/nutritionist-settings.entity';
import { DietChangeAudit } from './entities/diet-change-audit.entity';
import { MeasurementDefinition } from './entities/measurement-definition.entity';
import { ProgressMeasurement } from './entities/progress-measurement.entity';
import { MealHistoryFood } from './entities/meal-history-food.entity';

import { DietsService } from './services/diets.service';
import { DietMealsService } from './services/diet-meals.service';
import { MealHistoryService } from './services/meal-history.service';
import { MealHistoryChangesService } from './services/meal-history-changes.service';

import { ClinicalController } from './clinical.controller';
import { ClinicalService } from './clinical.service';
import {
  DietsController,
  PatientDietsController,
  DietEditWindowController,
} from './controllers/diets.controller';
import { DietMealsController } from './controllers/diet-meals.controller';
import { MealHistoryController } from './controllers/meal-history.controller';
import { MealHistoryChangesController } from './controllers/meal-history-changes.controller';
import { ProgressRecordController } from './controllers/progress-record.controller';
import { ProgressRecordService } from './services/progress-record.service';
import { HtmlToPdfService } from '../common/pdf/html-to-pdf.service';
import {
  ExchangeSystems,
  FoodExchangeItems,
  FoodExchanges,
  FoodGroupAssignments,
  FoodGroups,
  FoodNutrientValues,
  FoodPortions,
  FoodVariants,
  Foods,
  NutritionSources,
  Nutrients,
} from './entities/nutrition-catalog.entity';
import {
  DietItemNutrientSnapshots,
  DietMealItems,
  DietNutritionTargets,
} from './entities/diet-planning.entity';
import {
  DietMealItemsController,
  DietPlanningController,
} from './controllers/diet-planning.controller';
import {
  ExchangeSystemsController,
  FoodExchangesController,
  FoodGroupsController,
  FoodVariantsController,
  NutrientsController,
  NutritionSourcesController,
  FoodsController,
} from './controllers/nutrition-catalog.controller';
import { DietNutritionCalculatorService } from './services/diet-nutrition-calculator.service';
import { DietPlanningService } from './services/diet-planning.service';
import { NutritionCatalogService } from './services/nutrition-catalog.service';
import { SmaeCatalogService } from './services/smae-catalog.service';
import { SmaeCatalogController } from './controllers/smae-catalog.controller';
import { MeasurementDefinitionController } from './controllers/measurement-definition.controller';
import { MeasurementDefinitionService } from './services/measurement-definition.service';

@Module({
  imports: [
    AuthModule,
    PatientsModule,
    TypeOrmModule.forFeature([
      Diets,
      DietMeals,
      MealHistory,
      MealHistoryChanges,
      ProgressRecords,
      Patients,
      NutritionistSettings,
      DietChangeAudit,
      MeasurementDefinition,
      ProgressMeasurement,
      MealHistoryFood,
      NutritionSources,
      FoodGroups,
      Foods,
      FoodVariants,
      FoodGroupAssignments,
      Nutrients,
      FoodNutrientValues,
      FoodPortions,
      ExchangeSystems,
      FoodExchanges,
      FoodExchangeItems,
      DietMealItems,
      DietNutritionTargets,
      DietItemNutrientSnapshots,
    ]),
  ],
  controllers: [
    DietsController,
    PatientDietsController,
    DietEditWindowController,
    SmaeCatalogController,
    MeasurementDefinitionController,
    DietMealsController,
    MealHistoryController,
    MealHistoryChangesController,
    ClinicalController,
    ProgressRecordController,
    FoodGroupsController,
    FoodsController,
    FoodVariantsController,
    NutritionSourcesController,
    NutrientsController,
    ExchangeSystemsController,
    FoodExchangesController,
    DietPlanningController,
    DietMealItemsController,
  ],
  providers: [
    DietsService,
    DietMealsService,
    MealHistoryService,
    MealHistoryChangesService,
    ClinicalService,
    ProgressRecordService,
    HtmlToPdfService,
    NutritionCatalogService,
    SmaeCatalogService,
    MeasurementDefinitionService,
    DietNutritionCalculatorService,
    DietPlanningService,
  ],
  exports: [
    DietsService,
    DietMealsService,
    MealHistoryService,
    MealHistoryChangesService,
    ProgressRecordService,
    HtmlToPdfService,
  ],
})
export class ClinicalModule {}
