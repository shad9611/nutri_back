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

import { ProgressRecordService } from '../services/progress-record.service';
import { CreateProgressRecordDto } from '../dto/create-progress-record.dto';
import { UpdateProgressRecordDto } from '../dto/update-progress-record.dto';

@Controller({ path: 'progress_records', version: '1' })
export class ProgressRecordController {
  constructor(private readonly progressRecordService: ProgressRecordService) {}

  @Get()
  findAll(
    @Query('patientId', new ParseIntPipe({ optional: true }))
    patientId?: number,
  ) {
    return this.progressRecordService.findAll(patientId);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.progressRecordService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateProgressRecordDto) {
    return this.progressRecordService.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProgressRecordDto,
  ) {
    return this.progressRecordService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.progressRecordService.remove(id);
  }
}
