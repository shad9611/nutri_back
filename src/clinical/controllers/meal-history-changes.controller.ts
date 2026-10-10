import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';

import { MealHistoryChangesService } from '../services/meal-history-changes.service';
import { CreateMealHistoryChangeDto } from '../dto/create-meal-history-change.dto';

@Controller({
  path: 'meal-history/:mealHistoryId/changes',
  version: '1',
})
export class MealHistoryChangesController {
  constructor(
    private readonly mealHistoryChangesService: MealHistoryChangesService,
  ) {}

  @Get()
  findAll(@Param('mealHistoryId', ParseIntPipe) mealHistoryId: number) {
    return this.mealHistoryChangesService.list(mealHistoryId);
  }

  @Post()
  create(
    @Param('mealHistoryId', ParseIntPipe) mealHistoryId: number,
    @Body() dto: CreateMealHistoryChangeDto,
  ) {
    return this.mealHistoryChangesService.create(mealHistoryId, dto);
  }
}
