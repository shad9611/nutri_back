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
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';

import { DietMealsService } from '../services/diet-meals.service';
import { CreateDietMealDto } from '../dto/create-diet-meal.dto';
import { UpdateDietMealDto } from '../dto/update-diet-meal.dto';

@Controller({ path: 'diet_meals', version: '1' })
@UseGuards(JwtAuthGuard)
@ApiTags('Diet meals')
@ApiBearerAuth()
export class DietMealsController {
  constructor(private readonly dietMealsService: DietMealsService) {}

  @Get()
  findAll(
    @Req() request: Request & { user: { id: number } },
    @Query('dietId', new ParseIntPipe({ optional: true }))
    dietId?: number,
  ) {
    return this.dietMealsService.list(dietId, request.user.id);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.dietMealsService.findById(id, request.user.id);
  }

  @Post()
  create(
    @Body() dto: CreateDietMealDto,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.dietMealsService.create(dto, request.user.id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateDietMealDto,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.dietMealsService.update(id, dto, request.user.id);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.dietMealsService.remove(id, request.user.id);
  }
}
