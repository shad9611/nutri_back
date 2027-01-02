import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import { CreateManualFoodDto } from '../dto/create-manual-food.dto';
import { UpdateCatalogFoodDto } from '../dto/update-catalog-food.dto';
import { CatalogFoodManagementService } from '../services/catalog-food-management.service';
import { ManualFoodService } from '../services/manual-food.service';
import { NutritionCatalogQueryDto } from '../dto/nutrition-catalog-query.dto';
import { NutritionCatalogReaderService } from '../services/nutrition-catalog-reader.service';
import { Roles } from '../../auth/decorators/roles.decorator';
import { UserRole } from '../../users/user.enums';
import { RequireVerifiedLicense } from '../../auth/decorators/verified-license.decorator';

@Controller({ version: '1' })
export class NutritionCatalogController {
  constructor(
    private readonly catalog: NutritionCatalogReaderService,
    private readonly manualFoods: ManualFoodService,
    private readonly management: CatalogFoodManagementService,
  ) {}

  @RequireVerifiedLicense()
  @Roles(UserRole.NUTRITIONIST, UserRole.ADMIN)
  @Post('foods')
  createFood(@Body() dto: CreateManualFoodDto) {
    return this.manualFoods.create(dto);
  }

  @RequireVerifiedLicense()
  @Roles(UserRole.NUTRITIONIST, UserRole.ADMIN)
  @Patch('foods/:id')
  updateFood(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCatalogFoodDto,
  ) {
    return this.management.update(id, dto);
  }

  @RequireVerifiedLicense()
  @Roles(UserRole.NUTRITIONIST, UserRole.ADMIN)
  @Delete('foods/:id')
  removeFood(@Param('id', ParseIntPipe) id: number) {
    return this.management.remove(id);
  }

  @Get('food-groups')
  listGroups() {
    return this.catalog.listGroups();
  }

  @Get('foods')
  listFoods(@Query() query: NutritionCatalogQueryDto) {
    return this.catalog.listFoods(query);
  }

  @Get('foods/:id')
  getFood(@Param('id', ParseIntPipe) id: number) {
    return this.catalog.getFoodDetails(id);
  }

  @Get('foods/:id/portions')
  listPortions(@Param('id', ParseIntPipe) id: number) {
    return this.catalog.listPortions(id);
  }
}
