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

import { DietsService } from '../services/diets.service';
import { CreateDietDto } from '../dto/create-diet.dto';
import { UpdateDietDto } from '../dto/update-diet.dto';

@Controller({ path: 'diets', version: '1' })
@UseGuards(JwtAuthGuard)
@ApiTags('Diets')
@ApiBearerAuth()
export class DietsController {
  constructor(private readonly dietsService: DietsService) {}

  @Get()
  findAll(
    @Req() request: Request & { user: { id: number } },
    @Query('patientId', new ParseIntPipe({ optional: true }))
    patientId?: number,
  ) {
    return this.dietsService.list(patientId, request.user.id);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.dietsService.findById(id, request.user.id);
  }

  @Post()
  create(
    @Body() dto: CreateDietDto,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.dietsService.create(dto, request.user.id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateDietDto,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.dietsService.update(id, dto, request.user.id);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.dietsService.remove(id, request.user.id);
  }
}
