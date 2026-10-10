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

import { DietMealsService } from '../services/diet-meals.service';
import { CreateDietMealDto } from '../dto/create-diet-meal.dto';
import { UpdateDietMealDto } from '../dto/update-diet-meal.dto';

@Controller({ path: 'diet_meals', version: '1' })
export class DietMealsController {
  constructor(private readonly dietMealsService: DietMealsService) {}

  @Get()
  findAll(
    @Query('dietId', new ParseIntPipe({ optional: true }))
    dietId?: number,
  ) {
    return this.dietMealsService.list(dietId);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.dietMealsService.findById(id);
  }

  @Post()
  create(@Body() dto: CreateDietMealDto) {
    return this.dietMealsService.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateDietMealDto,
  ) {
    return this.dietMealsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.dietMealsService.remove(id);
  }
}
