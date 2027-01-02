import { RequireVerifiedLicense } from '../../auth/decorators/verified-license.decorator';
import {
  Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, Req,
} from '@nestjs/common';
import { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request';
import { MealHistoryService } from '../services/meal-history.service';
import { CreateMealHistoryDto } from '../dto/create-meal-history.dto';
import { UpdateMealHistoryDto } from '../dto/update-meal-history.dto';

@RequireVerifiedLicense()
@Controller({ path: 'meal_history', version: '1' })
export class MealHistoryController {
  constructor(private readonly mealHistoryService: MealHistoryService) {}

  @Get()
  findAll(
    @Query('patientId', new ParseIntPipe({ optional: true })) patientId: number | undefined,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.mealHistoryService.list(patientId, request.user);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number, @Req() request: AuthenticatedRequest) {
    return this.mealHistoryService.findById(id, request.user);
  }

  @Post()
  create(@Body() dto: CreateMealHistoryDto, @Req() request: AuthenticatedRequest) {
    return this.mealHistoryService.create(dto, request.user);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMealHistoryDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.mealHistoryService.update(id, dto, request.user);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number, @Req() request: AuthenticatedRequest) {
    return this.mealHistoryService.remove(id, request.user);
  }
}
