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

import { ProgressRecordService } from '../services/progress-record.service';
import { CreateProgressRecordDto } from '../dto/create-progress-record.dto';
import { UpdateProgressRecordDto } from '../dto/update-progress-record.dto';

@Controller({ path: 'progress_records', version: '1' })
@UseGuards(JwtAuthGuard)
@ApiTags('Progress records')
@ApiBearerAuth()
export class ProgressRecordController {
  constructor(private readonly progressRecordService: ProgressRecordService) {}

  @Get()
  findAll(
    @Req() request: Request & { user: { id: number } },
    @Query('patientId', new ParseIntPipe({ optional: true }))
    patientId?: number,
  ) {
    return this.progressRecordService.findAll(patientId, request.user.id);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.progressRecordService.findOne(id, request.user.id);
  }

  @Post()
  create(
    @Body() dto: CreateProgressRecordDto,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.progressRecordService.create(dto, request.user.id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProgressRecordDto,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.progressRecordService.update(id, dto, request.user.id);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.progressRecordService.remove(id, request.user.id);
  }
}
