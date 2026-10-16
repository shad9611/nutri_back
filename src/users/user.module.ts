import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { User } from './user.entity';
import { UsersController } from './user.controller';
import { UsersService } from './users.service';
import { PatientProfessionalAccess } from '../patients/patient-professional-access.entity';

@Module({
  imports: [TypeOrmModule.forFeature([User, PatientProfessionalAccess])],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
