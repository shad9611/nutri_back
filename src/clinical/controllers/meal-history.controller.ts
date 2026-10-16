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

import { MealHistoryService } from '../services/meal-history.service';
import { CreateMealHistoryDto } from '../dto/create-meal-history.dto';
import { UpdateMealHistoryDto } from '../dto/update-meal-history.dto';

@Controller({ path: 'meal_history', version: '1' })
@UseGuards(JwtAuthGuard)
@ApiTags('Meal history')
@ApiBearerAuth()
export class MealHistoryController {
  constructor(private readonly mealHistoryService: MealHistoryService) {}

  @Get()
  findAll(
    @Req() request: Request & { user: { id: number } },
    @Query('patientId', new ParseIntPipe({ optional: true }))
    patientId?: number,
  ) {
    return this.mealHistoryService.list(patientId, request.user.id);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.mealHistoryService.findById(id, request.user.id);
  }

  @Post()
  create(
    @Body() dto: CreateMealHistoryDto,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.mealHistoryService.create(dto, request.user.id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMealHistoryDto,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.mealHistoryService.update(id, dto, request.user.id);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.mealHistoryService.remove(id, request.user.id);
  }
}
