import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { ClinicalService } from './clinical.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller({ version: '1' })
@UseGuards(JwtAuthGuard)
@ApiTags('Clinical reports')
@ApiBearerAuth()
export class ClinicalController {
  constructor(private readonly clinicalService: ClinicalService) {}

  @Get('patients/:id/progress-report.pdf')
  async progressPdf(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: Request & { user: { id: number } },
    @Res() response: Response,
  ): Promise<void> {
    const pdf = await this.clinicalService.progressPdf(id, request.user.id);

    response.setHeader('Content-Type', 'application/pdf');
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="progreso-${id}.pdf"`,
    );

    response.send(pdf);
  }
}
