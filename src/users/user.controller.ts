import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';

import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get(':id')
  async findById(@Param('id', ParseIntPipe) id: number) {
    const user = await this.usersService.findById(id);

    return this.toResponse(user);
  }

  private toResponse(user: {
    id: number;
    name: string;
    email: string;
    role: string;
    professionalLicense: string | null;
    professionalLicenseStatus: string | null;
    status: boolean;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      professionalLicense: user.professionalLicense,
      professionalLicenseStatus: user.professionalLicenseStatus,
      status: user.status,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
