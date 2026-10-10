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

import { DietsService } from '../services/diets.service';
import { CreateDietDto } from '../dto/create-diet.dto';
import { UpdateDietDto } from '../dto/update-diet.dto';

@Controller({ path: 'diets', version: '1' })
export class DietsController {
  constructor(private readonly dietsService: DietsService) {}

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
