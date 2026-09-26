import { Module } from '@nestjs/common';
import { ClinicalController } from './clinical.controller';
import { ClinicalService } from './clinical.service';
import { HtmlToPdfService } from 'src/common/pdf/html-to-pdf.service';

@Module({
  controllers: [ClinicalController],
  providers: [ClinicalService, HtmlToPdfService],
})
export class ClinicalModule {}
