import { RequireVerifiedLicense } from '../auth/decorators/verified-license.decorator';
import { Controller, Get, Param, ParseIntPipe, Res } from '@nestjs/common';
import type { Response } from 'express';
import { Req } from '@nestjs/common';
import { AuthenticatedRequest } from '../auth/interfaces/authenticated-request';

import { ClinicalService } from './clinical.service';

@RequireVerifiedLicense()
@Controller({ version: '1' })
export class ClinicalController {
  constructor(private readonly clinicalService: ClinicalService) {}

  @Get('patients/:id/progress-report.pdf')
  async progressPdf(
    @Param('id', ParseIntPipe) id: number,
    @Res() response: Response,
    @Req() request: AuthenticatedRequest,
  ): Promise<void> {
    const pdf = await this.clinicalService.progressPdf(id, request.user);

    response.setHeader('Content-Type', 'application/pdf');
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="progreso-${id}.pdf"`,
    );

    response.send(pdf);
  }
}
