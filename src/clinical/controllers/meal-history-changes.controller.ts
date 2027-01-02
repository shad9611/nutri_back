import { RequireVerifiedLicense } from '../../auth/decorators/verified-license.decorator';
import { Body, Controller, Get, Param, ParseIntPipe, Post, Req } from '@nestjs/common';
import { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request';
import { MealHistoryChangesService } from '../services/meal-history-changes.service';
import { CreateMealHistoryChangeDto } from '../dto/create-meal-history-change.dto';

@RequireVerifiedLicense()
@Controller({ path: 'meal-history/:mealHistoryId/changes', version: '1' })
export class MealHistoryChangesController {
  constructor(private readonly mealHistoryChangesService: MealHistoryChangesService) {}

  @Get()
  findAll(
    @Param('mealHistoryId', ParseIntPipe) mealHistoryId: number,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.mealHistoryChangesService.list(mealHistoryId, request.user);
  }

  @Post()
  create(
    @Param('mealHistoryId', ParseIntPipe) mealHistoryId: number,
    @Body() dto: CreateMealHistoryChangeDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.mealHistoryChangesService.create(mealHistoryId, dto, request.user);
  }
}
