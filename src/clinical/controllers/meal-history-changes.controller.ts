import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';

import { MealHistoryChangesService } from '../services/meal-history-changes.service';
import { CreateMealHistoryChangeDto } from '../dto/create-meal-history-change.dto';

@Controller({
  path: 'meal-history/:mealHistoryId/changes',
  version: '1',
})
@UseGuards(JwtAuthGuard)
@ApiTags('Meal history changes')
@ApiBearerAuth()
export class MealHistoryChangesController {
  constructor(
    private readonly mealHistoryChangesService: MealHistoryChangesService,
  ) {}

  @Get()
  findAll(
    @Param('mealHistoryId', ParseIntPipe) mealHistoryId: number,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.mealHistoryChangesService.list(mealHistoryId, request.user.id);
  }

  @Post()
  create(
    @Param('mealHistoryId', ParseIntPipe) mealHistoryId: number,
    @Body() dto: CreateMealHistoryChangeDto,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.mealHistoryChangesService.create(
      mealHistoryId,
      dto,
      request.user.id,
    );
  }
}
