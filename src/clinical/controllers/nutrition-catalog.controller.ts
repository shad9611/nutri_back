import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { NutritionCatalogQueryDto } from '../dto/nutrition-catalog-query.dto';
import {
  CreateFoodDto,
  CreateFoodGroupDto,
  UpdateFoodDto,
  UpdateFoodGroupDto,
} from '../dto/nutrition-catalog-write.dto';
import {
  CreateFoodVariantDto,
  ReplaceFoodPortionsDto,
  ReplaceFoodNutrientsDto,
  UpdateFoodVariantDto,
} from '../dto/nutrition-variant-write.dto';
import { NutritionCatalogService } from '../services/nutrition-catalog.service';

@Controller({ path: 'food-groups', version: '1' })
@ApiTags('Nutrition catalog')
export class FoodGroupsController {
  constructor(private readonly catalogService: NutritionCatalogService) {}

  @Get()
  list() {
    return this.catalogService.listFoodGroups();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.catalogService.findFoodGroup(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  create(
    @Body() dto: CreateFoodGroupDto,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.catalogService.createFoodGroup(dto, request.user.id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateFoodGroupDto,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.catalogService.updateFoodGroup(id, dto, request.user.id);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.catalogService.removeFoodGroup(id, request.user.id);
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

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  create(
    @Body() dto: CreateFoodDto,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.catalogService.createFood(dto, request.user.id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateFoodDto,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.catalogService.updateFood(id, dto, request.user.id);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.catalogService.removeFood(id, request.user.id);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.catalogService.findFoodDetails(id);
  }

  @Get(':id/variants')
  listVariants(@Param('id', ParseIntPipe) id: number) {
    return this.catalogService.listVariants(id);
  }

  @Post(':id/variants')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  createVariant(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateFoodVariantDto,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.catalogService.createFoodVariant(id, dto, request.user.id);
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

@Controller({ path: 'food-variants', version: '1' })
@ApiTags('Nutrition catalog')
export class FoodVariantsController {
  constructor(private readonly catalogService: NutritionCatalogService) {}

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateFoodVariantDto,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.catalogService.updateFoodVariant(id, dto, request.user.id);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.catalogService.removeFoodVariant(id, request.user.id);
  }

  @Put(':id/nutrients')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  replaceNutrients(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReplaceFoodNutrientsDto,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.catalogService.replaceFoodNutrients(id, dto, request.user.id);
  }

  @Put(':id/portions')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  replacePortions(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReplaceFoodPortionsDto,
    @Req() request: Request & { user: { id: number } },
  ) {
    return this.catalogService.replaceFoodPortions(id, dto, request.user.id);
  }
}

@Controller({ path: 'nutrition-sources', version: '1' })
@ApiTags('Nutrition catalog')
export class NutritionSourcesController {
  constructor(private readonly catalogService: NutritionCatalogService) {}

  @Get()
  list() {
    return this.catalogService.listNutritionSources();
  }
}

@Controller({ path: 'nutrients', version: '1' })
@ApiTags('Nutrition catalog')
export class NutrientsController {
  constructor(private readonly catalogService: NutritionCatalogService) {}

  @Get()
  list() {
    return this.catalogService.listNutrientDefinitions();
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
