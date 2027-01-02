import { RequireVerifiedLicense } from '../../auth/decorators/verified-license.decorator';
import {
  Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, Req,
} from '@nestjs/common';
import { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request';
import { ProgressRecordService } from '../services/progress-record.service';
import { CreateProgressRecordDto } from '../dto/create-progress-record.dto';
import { UpdateProgressRecordDto } from '../dto/update-progress-record.dto';

@RequireVerifiedLicense()
@Controller({ path: 'progress_records', version: '1' })
export class ProgressRecordController {
  constructor(private readonly progressRecordService: ProgressRecordService) {}

  @Get()
  findAll(
    @Query('patientId', new ParseIntPipe({ optional: true })) patientId: number | undefined,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.progressRecordService.findAll(patientId, request.user);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number, @Req() request: AuthenticatedRequest) {
    return this.progressRecordService.findOne(id, request.user);
  }

  @Post()
  create(@Body() dto: CreateProgressRecordDto, @Req() request: AuthenticatedRequest) {
    return this.progressRecordService.create(dto, request.user);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProgressRecordDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.progressRecordService.update(id, dto, request.user);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number, @Req() request: AuthenticatedRequest) {
    return this.progressRecordService.remove(id, request.user);
  }
}
