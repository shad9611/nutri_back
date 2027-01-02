import {
  BadGatewayException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SmaeFoodSearchDto } from '../dto/smae-catalog-query.dto';
import {
  SmaeGroupQueryDto,
  SmaePreparedFoodSearchDto,
  SmaeSectionQueryDto,
} from '../dto/smae-catalog-query.dto';
import { SmaeFoodNutritionalData } from '../dto/smae-catalog.types';

@Injectable()
export class SmaeCatalogService {
  private readonly baseUrl: string | undefined;

  constructor(configService: ConfigService) {
    this.baseUrl = configService.get<string>('smae.apiUrl');
  }

  isConfigured(): boolean {
    return Boolean(this.baseUrl?.trim());
  }

  listEditions(): Promise<unknown> {
    return this.get('/api/v1/editions');
  }

  listFoodGroups(editionId: string): Promise<unknown> {
    return this.get('/api/v1/food-groups', { editionId });
  }

  listFoodSubgroups(query: SmaeGroupQueryDto): Promise<unknown> {
    return this.get('/api/v1/food-subgroups', { groupId: query.groupId });
  }

  listSections(query: SmaeSectionQueryDto): Promise<unknown> {
    return this.get('/api/v1/sections', {
      editionId: query.editionId,
      ...(query.groupId ? { groupId: query.groupId } : {}),
      ...(query.subgroupId ? { subgroupId: query.subgroupId } : {}),
    });
  }

  listFoods(query: SmaeFoodSearchDto): Promise<unknown> {
    return this.get('/api/v1/foods', {
      editionId: query.editionId,
      page: query.page,
      pageSize: query.pageSize,
      ...(query.q ? { q: query.q } : {}),
      ...(query.sectionId ? { sectionId: query.sectionId } : {}),
      ...(query.groupId ? { groupId: query.groupId } : {}),
      ...(query.subgroupId ? { subgroupId: query.subgroupId } : {}),
    });
  }

  listFoodPortions(foodId: string): Promise<unknown> {
    return this.get(`/api/v1/foods/${encodeURIComponent(foodId)}/portions`);
  }

  getFoodNutritionalData(
    foodId: string,
    portionId?: string,
  ): Promise<SmaeFoodNutritionalData> {
    return this.get<SmaeFoodNutritionalData>(
      `/api/v1/foods/${encodeURIComponent(foodId)}/nutritional-data`,
      portionId ? { portionId } : {},
    );
  }

  listDataDefinitions(editionId: string): Promise<unknown> {
    return this.get('/api/v1/data-definitions', { editionId });
  }

  listMeasurementUnits(): Promise<unknown> {
    return this.get('/api/v1/measurement-units');
  }

  listRestaurantBrands(editionId: string): Promise<unknown> {
    return this.get('/api/v1/restaurant-brands', { editionId });
  }

  listPreparedFoods(query: SmaePreparedFoodSearchDto): Promise<unknown> {
    return this.get('/api/v1/prepared-foods', {
      editionId: query.editionId,
      page: query.page,
      pageSize: query.pageSize,
      ...(query.q ? { q: query.q } : {}),
      ...(query.type ? { type: query.type } : {}),
      ...(query.sectionId ? { sectionId: query.sectionId } : {}),
      ...(query.brandId ? { brandId: query.brandId } : {}),
    });
  }

  listPreparedFoodPortions(preparedFoodId: string): Promise<unknown> {
    return this.get(
      `/api/v1/prepared-foods/${encodeURIComponent(preparedFoodId)}/portions`,
    );
  }

  listPreparedFoodEquivalents(
    preparedFoodId: string,
    portionId?: string,
  ): Promise<unknown> {
    return this.get(
      `/api/v1/prepared-foods/${encodeURIComponent(preparedFoodId)}/equivalents`,
      portionId ? { portionId } : {},
    );
  }

  private async get<T>(
    path: string,
    query: Record<string, string | number | undefined> = {},
  ): Promise<T> {
    if (!this.baseUrl) {
      throw new ServiceUnavailableException(
        'SMAE_API_URL no está configurada.',
      );
    }
    const url = new URL(path, this.baseUrl);
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) url.searchParams.set(key, String(value));
    }

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'GET',
        headers: { accept: 'application/json' },
        signal: AbortSignal.timeout(5000),
      });
    } catch (error) {
      throw new ServiceUnavailableException(
        'No fue posible conectarse con SMAE Catalog.',
        { cause: error },
      );
    }
    if (!response.ok) {
      throw new BadGatewayException(
        `SMAE Catalog respondió con estado ${response.status}.`,
      );
    }
    return (await response.json()) as T;
  }
}
