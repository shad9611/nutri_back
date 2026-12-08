import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import {
  CreateMeasurementDefinitionDto,
  UpdateMeasurementDefinitionDto,
} from '../dto/measurement-definition.dto';
import { MeasurementDefinitionService } from '../services/measurement-definition.service';

@Controller({ path: 'measurement-definitions', version: '1' })
@UseGuards(JwtAuthGuard)
@ApiTags('Measurement definitions')
@ApiBearerAuth()
export class MeasurementDefinitionController {
  constructor(private readonly service: MeasurementDefinitionService) {}

  @Get()
  list(@Req() request: Request & { user: { id: number } }) {
    return this.service.list(request.user.id);
  }

  @Post()
  create(
    @Req() request: Request & { user: { id: number } },
    @Body() dto: CreateMeasurementDefinitionDto,
  ) {
    return this.service.create(request.user.id, dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: Request & { user: { id: number } },
    @Body() dto: UpdateMeasurementDefinitionDto,
  ) {
    return this.service.update(id, request.user.id, dto);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.service.remove(id, request.user.id);
  }
}
