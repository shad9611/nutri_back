import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { IsOptional, IsUUID } from 'class-validator';
import { ImportSmaeFoodDto } from '../dto/import-smae-food.dto';
import {
  SmaeEditionQueryDto,
  SmaeFoodSearchDto,
  SmaeGroupQueryDto,
} from '../dto/smae-catalog-query.dto';
import { SmaeFoodImportService } from '../services/smae-food-import.service';
import { Roles } from '../../auth/decorators/roles.decorator';
import { UserRole } from '../../users/user.enums';

class SmaePreviewQuery {
  @IsUUID() editionId!: string;
  @IsOptional() @IsUUID() groupId?: string;
  @IsOptional() @IsUUID() subgroupId?: string;
}

@Controller({ path: 'smae-catalog', version: '1' })
export class SmaeFoodImportController {
  constructor(private readonly service: SmaeFoodImportService) {}

  @Get('status') status() {
    return this.service.status();
  }
  @Get('editions') editions() {
    return this.service.editions();
  }
  @Get('food-groups') groups(@Query() query: SmaeEditionQueryDto) {
    return this.service.groups(query.editionId);
  }
  @Get('food-subgroups') subgroups(@Query() query: SmaeGroupQueryDto) {
    return this.service.subgroups(query.groupId);
  }
  @Get('foods') foods(@Query() query: SmaeFoodSearchDto) {
    return this.service.foods(query.editionId, query.q, query.page);
  }
  @Get('foods/:foodId/preview') preview(
    @Param('foodId', new ParseUUIDPipe()) foodId: string,
    @Query() query: SmaePreviewQuery,
  ) {
    return this.service.preview(
      query.editionId,
      foodId,
      query.subgroupId ?? query.groupId,
    );
  }
  @Roles(UserRole.ADMIN)
  @Post('foods/import') importFood(@Body() dto: ImportSmaeFoodDto) {
    return this.service.import(dto);
  }
}
