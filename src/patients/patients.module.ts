import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Patients } from './patient.entity';
import { PatientsController } from './patients.controller';
import { PatientsService } from './patients.service';
import { NutritionConfigService } from 'src/clinical/nutrition-config/nutrition-config.service';

@Module({
  imports: [TypeOrmModule.forFeature([Patients])],
  controllers: [PatientsController],
  providers: [PatientsService, NutritionConfigService],
  exports: [PatientsService],
})
export class PatientsModule {}
