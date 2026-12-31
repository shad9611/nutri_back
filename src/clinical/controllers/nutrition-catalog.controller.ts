import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { NutritionCatalogQueryDto } from '../dto/nutrition-catalog-query.dto';
import { NutritionCatalogReaderService } from '../services/nutrition-catalog-reader.service';

@Controller({ version: '1' })
export class NutritionCatalogController {
  constructor(private readonly catalog: NutritionCatalogReaderService) {}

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
