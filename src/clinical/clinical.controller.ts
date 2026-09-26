import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsIn, IsInt, Min } from 'class-validator';
import type { Response } from 'express';
import { ClinicalService } from './clinical.service';

class Id {
  @Type(() => Number) @IsInt() @Min(1) id!: number;
}
class Resource {
  @IsIn(['diets', 'diet_meals', 'meal_history', 'progress_records'])
  resource!: string;
}
class PatientQuery {
  @Type(() => Number) @IsInt() @Min(1) patientId?: number;
}

@Controller({ version: '1' })
export class ClinicalController {
  constructor(private readonly service: ClinicalService) {}
  @Get(':resource') list(
    @Param() { resource }: Resource,
    @Query() query: PatientQuery,
  ) {
    return this.service.list(resource, query.patientId);
  }
  @Post(':resource') create(
    @Param() { resource }: Resource,
    @Body() body: Record<string, unknown>,
  ) {
    return this.service.create(resource, body);
  }
  @Patch(':resource/:id') update(
    @Param() { resource }: Resource,
    @Param() { id }: Id,
    @Body() body: Record<string, unknown>,
  ) {
    return this.service.update(resource, id, body);
  }
  @Delete(':resource/:id') @HttpCode(204) async remove(
    @Param() { resource }: Resource,
    @Param() { id }: Id,
  ) {
    await this.service.remove(resource, id);
  }
  @Post('meal-history/:id/changes') changes(
    @Param() { id }: Id,
    @Body() body: Record<string, unknown>,
  ) {
    return this.service.addMealChange(id, body);
  }
  @Get('patients/:id/progress-report.pdf') async progressPdf(
    @Param() { id }: Id,
    @Res() response: Response,
  ) {
    const pdf = await this.service.progressPdf(id);
    response.setHeader('Content-Type', 'application/pdf');
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="progreso-${id}.pdf"`,
    );
    response.send(pdf);
  }
}
