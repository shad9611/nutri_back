import {
  BadGatewayException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SmaeCatalogService } from './smae-catalog.service';

describe('SmaeCatalogService', () => {
  const createService = (url?: string) =>
    new SmaeCatalogService({ get: () => url } as unknown as ConfigService);

  afterEach(() => jest.restoreAllMocks());

  it('envía los filtros y la paginación al catálogo', async () => {
    const fetchMock = jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(
        new Response(JSON.stringify({ items: [] }), { status: 200 }),
      );
    await expect(
      createService('http://example.test').listFoods({
        editionId: 'edition',
        page: 2,
        pageSize: 10,
        q: 'arroz',
      }),
    ).resolves.toEqual({ items: [] });
    const url = new URL(String(fetchMock.mock.calls[0][0]));
    expect(url.pathname).toBe('/api/v1/foods');
    expect(url.searchParams.get('q')).toBe('arroz');
    expect(url.searchParams.get('page')).toBe('2');
  });

  it('informa cuando falta la configuración', async () => {
    await expect(createService().listEditions()).rejects.toThrow(
      ServiceUnavailableException,
    );
  });

  it('propaga respuestas fallidas como error de catálogo', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(new Response('', { status: 502 }));
    await expect(
      createService('http://example.test').listEditions(),
    ).rejects.toThrow(BadGatewayException);
  });
});
