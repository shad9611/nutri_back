import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { NutritionCatalogQueryDto } from '../dto/nutrition-catalog-query.dto';
import { NutritionCatalogService } from '../services/nutrition-catalog.service';

@Controller({ path: 'food-groups', version: '1' })
@ApiTags('Nutrition catalog')
export class FoodGroupsController {
  constructor(private readonly catalogService: NutritionCatalogService) {}

  @Get()
  list() {
    return this.catalogService.listFoodGroups();
  }
}

@Controller({ path: 'foods', version: '1' })
@ApiTags('Nutrition catalog')
export class FoodsController {
  constructor(private readonly catalogService: NutritionCatalogService) {}

  @Get()
  list(@Query() query: NutritionCatalogQueryDto) {
    return this.catalogService.listFoods(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.catalogService.findFoodDetails(id);
  }

  @Get(':id/variants')
  listVariants(@Param('id', ParseIntPipe) id: number) {
    return this.catalogService.listVariants(id);
  }

  @Get(':id/nutrients')
  listNutrients(@Param('id', ParseIntPipe) id: number) {
    return this.catalogService.listNutrients(id);
  }

  @Get(':id/portions')
  listPortions(@Param('id', ParseIntPipe) id: number) {
    return this.catalogService.listPortions(id);
  }
}

@Controller({ path: 'exchange-systems', version: '1' })
@ApiTags('Nutrition catalog')
export class ExchangeSystemsController {
  constructor(private readonly catalogService: NutritionCatalogService) {}

  @Get()
  list() {
    return this.catalogService.listPublishedExchangeSystems();
  }

  @Get(':id/exchanges')
  listExchanges(@Param('id', ParseIntPipe) id: number) {
    return this.catalogService.listExchanges(id);
  }
}

@Controller({ path: 'food-exchanges', version: '1' })
@ApiTags('Nutrition catalog')
export class FoodExchangesController {
  constructor(private readonly catalogService: NutritionCatalogService) {}

  @Get(':id/items')
  listItems(@Param('id', ParseIntPipe) id: number) {
    return this.catalogService.listExchangeItems(id);
  }
}
