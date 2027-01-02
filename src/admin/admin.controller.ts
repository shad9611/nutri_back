import {
  Controller, Get, Param, ParseIntPipe, Patch, Body, Req,
} from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { AuthenticatedRequest } from '../auth/interfaces/authenticated-request';
import { UserRole } from '../users/user.enums';
import { ReviewProfessionalLicenseDto } from './dto/review-professional-license.dto';
import { AdminService } from './admin.service';

@Roles(UserRole.ADMIN)
@Controller({ path: 'admin', version: '1' })
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('professional-licenses/pending')
  listProfessionalLicenses() {
    return this.adminService.listProfessionalLicenses();
  }

  @Patch('professional-licenses/:userId')
  reviewProfessionalLicense(
    @Param('userId', ParseIntPipe) userId: number,
    @Body() dto: ReviewProfessionalLicenseDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.adminService.reviewProfessionalLicense(
      userId,
      request.user.id,
      dto,
    );
  }
}
