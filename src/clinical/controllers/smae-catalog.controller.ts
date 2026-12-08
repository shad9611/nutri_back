import {
  Controller,
  Get,
  Param,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import {
  SmaeEditionQueryDto,
  SmaeFoodNutritionalDataQueryDto,
  SmaeFoodSearchDto,
  SmaeGroupQueryDto,
  SmaePreparedFoodSearchDto,
  SmaeSectionQueryDto,
} from '../dto/smae-catalog-query.dto';
import { PatientAccessService } from '../../patients/patient-access.service';
import { SmaeCatalogService } from '../services/smae-catalog.service';

@Controller({ path: 'smae-catalog', version: '1' })
@UseGuards(JwtAuthGuard)
@ApiTags('SMAE Catalog')
@ApiBearerAuth()
export class SmaeCatalogController {
  constructor(
    private readonly catalog: SmaeCatalogService,
    private readonly patientAccess: PatientAccessService,
  ) {}

  @Get('editions')
  async editions(@Req() request: Request & { user: { id: number } }) {
    await this.patientAccess.requireProfessionalUser(request.user.id);
    return this.catalog.listEditions();
  }

  @Get('food-groups')
  async foodGroups(
    @Query() query: SmaeEditionQueryDto,
    @Req() request: Request & { user: { id: number } },
  ) {
    await this.patientAccess.requireProfessionalUser(request.user.id);
    return this.catalog.listFoodGroups(query.editionId);
  }

  @Get('food-subgroups')
  async foodSubgroups(
    @Query() query: SmaeGroupQueryDto,
    @Req() request: Request & { user: { id: number } },
  ) {
    await this.patientAccess.requireProfessionalUser(request.user.id);
    return this.catalog.listFoodSubgroups(query);
  }

  @Get('sections')
  async sections(
    @Query() query: SmaeSectionQueryDto,
    @Req() request: Request & { user: { id: number } },
  ) {
    await this.patientAccess.requireProfessionalUser(request.user.id);
    return this.catalog.listSections(query);
  }

  @Get('foods')
  async foods(
    @Query() query: SmaeFoodSearchDto,
    @Req() request: Request & { user: { id: number } },
  ) {
    await this.patientAccess.requireProfessionalUser(request.user.id);
    return this.catalog.listFoods(query);
  }

  @Get('foods/:foodId/portions')
  async portions(
    @Param('foodId') foodId: string,
    @Req() request: Request & { user: { id: number } },
  ) {
    await this.patientAccess.requireProfessionalUser(request.user.id);
    return this.catalog.listFoodPortions(foodId);
  }

  @Get('foods/:foodId/nutritional-data')
  async nutritionalData(
    @Param('foodId') foodId: string,
    @Query() query: SmaeFoodNutritionalDataQueryDto,
    @Req() request: Request & { user: { id: number } },
  ) {
    await this.patientAccess.requireProfessionalUser(request.user.id);
    return this.catalog.getFoodNutritionalData(foodId, query.portionId);
  }

  @Get('data-definitions')
  async dataDefinitions(
    @Query() query: SmaeEditionQueryDto,
    @Req() request: Request & { user: { id: number } },
  ) {
    await this.patientAccess.requireProfessionalUser(request.user.id);
    return this.catalog.listDataDefinitions(query.editionId);
  }

  @Get('measurement-units')
  async measurementUnits(
    @Req() request: Request & { user: { id: number } },
  ) {
    await this.patientAccess.requireProfessionalUser(request.user.id);
    return this.catalog.listMeasurementUnits();
  }

  @Get('restaurant-brands')
  async restaurantBrands(
    @Query() query: SmaeEditionQueryDto,
    @Req() request: Request & { user: { id: number } },
  ) {
    await this.patientAccess.requireProfessionalUser(request.user.id);
    return this.catalog.listRestaurantBrands(query.editionId);
  }

  @Get('prepared-foods')
  async preparedFoods(
    @Query() query: SmaePreparedFoodSearchDto,
    @Req() request: Request & { user: { id: number } },
  ) {
    await this.patientAccess.requireProfessionalUser(request.user.id);
    return this.catalog.listPreparedFoods(query);
  }

  @Get('prepared-foods/:preparedFoodId/portions')
  async preparedFoodPortions(
    @Param('preparedFoodId') preparedFoodId: string,
    @Req() request: Request & { user: { id: number } },
  ) {
    await this.patientAccess.requireProfessionalUser(request.user.id);
    return this.catalog.listPreparedFoodPortions(preparedFoodId);
  }

  @Get('prepared-foods/:preparedFoodId/equivalents')
  async preparedFoodEquivalents(
    @Param('preparedFoodId') preparedFoodId: string,
    @Query('portionId') portionId: string | undefined,
    @Req() request: Request & { user: { id: number } },
  ) {
    await this.patientAccess.requireProfessionalUser(request.user.id);
    return this.catalog.listPreparedFoodEquivalents(
      preparedFoodId,
      portionId,
    );
  }
}
