import { Controller, Get, Param, ParseIntPipe, Res } from '@nestjs/common';
import type { Response } from 'express';

import { ClinicalService } from './clinical.service';

@Controller({ version: '1' })
export class ClinicalController {
  constructor(private readonly clinicalService: ClinicalService) {}

  @Get('patients/:id/progress-report.pdf')
  async progressPdf(
    @Param('id', ParseIntPipe) id: number,
    @Res() response: Response,
  ): Promise<void> {
    const pdf = await this.clinicalService.progressPdf(id);

    response.setHeader('Content-Type', 'application/pdf');
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="progreso-${id}.pdf"`,
    );

    response.send(pdf);
  }
}
