import { RequireVerifiedLicense } from '../../auth/decorators/verified-license.decorator';
import {
  Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Put, Query, Req,
} from '@nestjs/common';
import { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request';
import { ReplaceDietMealsDto } from '../dto/replace-diet-meals.dto';
import { DietMealPlanningService } from '../services/diet-meal-planning.service';
import { DietsService } from '../services/diets.service';
import { CreateDietDto } from '../dto/create-diet.dto';
import { UpdateDietDto } from '../dto/update-diet.dto';

@RequireVerifiedLicense()
@Controller({ path: 'diets', version: '1' })
export class DietsController {
  constructor(
    private readonly dietsService: DietsService,
    private readonly planning: DietMealPlanningService,
  ) {}

  @Get()
  findAll(
    @Query('patientId', new ParseIntPipe({ optional: true })) patientId: number | undefined,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.dietsService.list(patientId, request.user);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number, @Req() request: AuthenticatedRequest) {
    return this.dietsService.findById(id, request.user);
  }

  @Get(':id/editor')
  getEditor(@Param('id', ParseIntPipe) id: number, @Req() request: AuthenticatedRequest) {
    return this.planning.getEditor(id, request.user);
  }

  @Put(':id/meals')
  replaceMeals(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReplaceDietMealsDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.planning.replaceMeals(id, dto, request.user);
  }

  @Post()
  create(@Body() dto: CreateDietDto, @Req() request: AuthenticatedRequest) {
    return this.dietsService.create(dto, request.user);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateDietDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.dietsService.update(id, dto, request.user);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number, @Req() request: AuthenticatedRequest) {
    return this.dietsService.remove(id, request.user);
  }
}
