import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import {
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
} from './entities/nutrition-catalog.entity';
import {
  DietMealItems,
  DietNutritionTargets,
  DietItemNutrientSnapshots,
} from './entities/diet-planning.entity';
import { Diets } from './entities/diet.entity';
import { DietMeals } from './entities/diet-meal.entity';
import { MealHistory } from './entities/meal-history.entity';
import { MealHistoryChanges } from './entities/meal-history-change.entity';
import { ProgressRecords } from './entities/progress-record.entity';
import { Patients } from '../patients/patient.entity';

import { DietMealPlanningService } from './services/diet-meal-planning.service';
import { DietItemCalculationService } from './services/diet-item-calculation.service';
import { DietMacroTargetService } from './services/diet-macro-target.service';
import { NutritionCatalogReaderService } from './services/nutrition-catalog-reader.service';
import { ManualFoodService } from './services/manual-food.service';
import { CatalogFoodManagementService } from './services/catalog-food-management.service';
import { SmaeCatalogService } from './services/smae-catalog.service';
import { SmaeFoodImportService } from './services/smae-food-import.service';
import { SmaeFoodImportController } from './controllers/smae-food-import.controller';
import { DietNutritionCalculatorService } from './services/diet-nutrition-calculator.service';
import { DietsService } from './services/diets.service';
import { DietMealsService } from './services/diet-meals.service';
import { MealHistoryService } from './services/meal-history.service';
import { MealHistoryChangesService } from './services/meal-history-changes.service';

import { NutritionCatalogController } from './controllers/nutrition-catalog.controller';
import { ClinicalController } from './clinical.controller';
import { ClinicalService } from './clinical.service';
import { DietsController } from './controllers/diets.controller';
import { DietMealsController } from './controllers/diet-meals.controller';
import { MealHistoryController } from './controllers/meal-history.controller';
import { MealHistoryChangesController } from './controllers/meal-history-changes.controller';
import { ProgressRecordController } from './controllers/progress-record.controller';
import { ProgressRecordService } from './services/progress-record.service';
import { HtmlToPdfService } from 'src/common/pdf/html-to-pdf.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DietMealItems,
      DietNutritionTargets,
      DietItemNutrientSnapshots,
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
      Diets,
      DietMeals,
      MealHistory,
      MealHistoryChanges,
      ProgressRecords,
      Patients,
    ]),
  ],
  controllers: [
    SmaeFoodImportController,
    NutritionCatalogController,
    DietsController,
    DietMealsController,
    MealHistoryController,
    MealHistoryChangesController,
    ClinicalController,
    ProgressRecordController,
  ],
  providers: [
    DietMealPlanningService,
    DietItemCalculationService,
    DietMacroTargetService,
    NutritionCatalogReaderService,
    ManualFoodService,
    CatalogFoodManagementService,
    SmaeCatalogService,
    SmaeFoodImportService,
    DietNutritionCalculatorService,
    DietsService,
    DietMealsService,
    MealHistoryService,
    MealHistoryChangesService,
    ClinicalService,
    ProgressRecordService,
    HtmlToPdfService,
  ],
  exports: [
    DietMealPlanningService,
    DietItemCalculationService,
    DietMacroTargetService,
    NutritionCatalogReaderService,
    SmaeCatalogService,
    DietNutritionCalculatorService,
    DietsService,
    DietMealsService,
    MealHistoryService,
    MealHistoryChangesService,
    ProgressRecordService,
    HtmlToPdfService,
  ],
})
export class ClinicalModule {}
