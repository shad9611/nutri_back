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
  Query,
} from '@nestjs/common';

import { ReplaceDietMealsDto } from '../dto/replace-diet-meals.dto';
import { DietMealPlanningService } from '../services/diet-meal-planning.service';
import { DietsService } from '../services/diets.service';
import { CreateDietDto } from '../dto/create-diet.dto';
import { UpdateDietDto } from '../dto/update-diet.dto';

@Controller({ path: 'diets', version: '1' })
export class DietsController {
  constructor(
    private readonly dietsService: DietsService,
    private readonly planning: DietMealPlanningService,
  ) {}

  @Get()
  findAll(
    @Query('patientId', new ParseIntPipe({ optional: true }))
    patientId?: number,
  ) {
    return this.dietsService.list(patientId);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.dietsService.findById(id);
  }

  @Get(':id/editor')
  getEditor(@Param('id', ParseIntPipe) id: number) {
    return this.planning.getEditor(id);
  }

  @Put(':id/meals')
  replaceMeals(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReplaceDietMealsDto,
  ) {
    return this.planning.replaceMeals(id, dto);
  }

  @Post()
  create(@Body() dto: CreateDietDto) {
    return this.dietsService.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateDietDto) {
    return this.dietsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.dietsService.remove(id);
  }
}
