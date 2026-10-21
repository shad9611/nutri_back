import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import {
  PlanDietMealItemDto,
  UpdateDietMealItemDto,
  UpsertDietNutritionTargetDto,
} from '../dto/plan-diet-meal-item.dto';
import { ReplaceDietMealsDto } from '../dto/replace-diet-meals.dto';
import { DietPlanningService } from '../services/diet-planning.service';

@Controller({ path: 'diets', version: '1' })
@UseGuards(JwtAuthGuard)
@ApiTags('Diet planning')
@ApiBearerAuth()
export class DietPlanningController {
  constructor(private readonly planningService: DietPlanningService) {}

  @Get(':dietId/editor')
  editorData(
    @Param('dietId', ParseIntPipe) dietId: number,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.planningService.getEditorData(dietId, request.user.id);
  }

  @Put(':dietId/meals')
  replaceMeals(
    @Param('dietId', ParseIntPipe) dietId: number,
    @Req() request: Request & { user: { id: number } },
    @Body() dto: ReplaceDietMealsDto,
  ) {
    return this.planningService.replaceMeals(dietId, request.user.id, dto);
  }

  @Post(':dietId/nutrition-preview')
  previewMeals(
    @Param('dietId', ParseIntPipe) dietId: number,
    @Req() request: Request & { user: { id: number } },
    @Body() dto: ReplaceDietMealsDto,
  ) {
    return this.planningService.previewMeals(dietId, request.user.id, dto);
  }

  @Post(':dietId/publish')
  publish(
    @Param('dietId', ParseIntPipe) dietId: number,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.planningService.publish(dietId, request.user.id);
  }

  @Post(':dietId/meals/:mealId/items')
  addItem(
    @Param('dietId', ParseIntPipe) dietId: number,
    @Param('mealId', ParseIntPipe) mealId: number,
    @Req() request: Request & { user: { id: number } },
    @Body() dto: PlanDietMealItemDto,
  ) {
    return this.planningService.addItem(dietId, mealId, request.user.id, dto);
  }

  @Get(':dietId/nutrition-summary')
  nutritionSummary(
    @Param('dietId', ParseIntPipe) dietId: number,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.planningService.nutritionSummary(dietId, request.user.id);
  }

  @Put(':dietId/nutrition-targets')
  upsertTargets(
    @Param('dietId', ParseIntPipe) dietId: number,
    @Req() request: Request & { user: { id: number } },
    @Body() dto: UpsertDietNutritionTargetDto,
  ) {
    return this.planningService.upsertTargets(dietId, request.user.id, dto);
  }
}

@Controller({ path: 'diet-meal-items', version: '1' })
@UseGuards(JwtAuthGuard)
@ApiTags('Diet planning')
@ApiBearerAuth()
export class DietMealItemsController {
  constructor(private readonly planningService: DietPlanningService) {}

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: Request & { user: { id: number } },
    @Body() dto: UpdateDietMealItemDto,
  ) {
    return this.planningService.updateItem(id, request.user.id, dto);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.planningService.removeItem(id, request.user.id);
  }
}
