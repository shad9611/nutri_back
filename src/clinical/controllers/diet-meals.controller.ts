import { RequireVerifiedLicense } from '../../auth/decorators/verified-license.decorator';
import {
  Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, Req,
} from '@nestjs/common';
import { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request';
import { DietMealsService } from '../services/diet-meals.service';
import { CreateDietMealDto } from '../dto/create-diet-meal.dto';
import { UpdateDietMealDto } from '../dto/update-diet-meal.dto';

@RequireVerifiedLicense()
@Controller({ path: 'diet_meals', version: '1' })
export class DietMealsController {
  constructor(private readonly dietMealsService: DietMealsService) {}

  @Get()
  findAll(
    @Query('dietId', new ParseIntPipe({ optional: true })) dietId: number | undefined,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.dietMealsService.list(dietId, request.user);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number, @Req() request: AuthenticatedRequest) {
    return this.dietMealsService.findById(id, request.user);
  }

  @Post()
  create(@Body() dto: CreateDietMealDto, @Req() request: AuthenticatedRequest) {
    return this.dietMealsService.create(dto, request.user);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateDietMealDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.dietMealsService.update(id, dto, request.user);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number, @Req() request: AuthenticatedRequest) {
    return this.dietMealsService.remove(id, request.user);
  }
}
