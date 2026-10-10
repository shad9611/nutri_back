import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import { MealHistoryService } from '../services/meal-history.service';
import { CreateMealHistoryDto } from '../dto/create-meal-history.dto';
import { UpdateMealHistoryDto } from '../dto/update-meal-history.dto';

@Controller({ path: 'meal_history', version: '1' })
export class MealHistoryController {
  constructor(private readonly mealHistoryService: MealHistoryService) {}

  @Get()
  findAll(
    @Query('patientId', new ParseIntPipe({ optional: true }))
    patientId?: number,
  ) {
    return this.mealHistoryService.list(patientId);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.mealHistoryService.findById(id);
  }

  @Post()
  create(@Body() dto: CreateMealHistoryDto) {
    return this.mealHistoryService.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMealHistoryDto,
  ) {
    return this.mealHistoryService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.mealHistoryService.remove(id);
  }
}
