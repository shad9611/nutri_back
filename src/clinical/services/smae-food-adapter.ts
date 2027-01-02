import { BadGatewayException } from '@nestjs/common';
import {
  SmaeFoodNutritionalData,
  SmaeNutritionalValue,
} from '../dto/smae-catalog.types';

type RecordValue = Record<string, unknown>;
const record = (value: unknown): value is RecordValue =>
  Boolean(value && typeof value === 'object' && !Array.isArray(value));

export function unwrapSmae(value: unknown): unknown {
  if (!record(value)) return value;
  if ('data' in value) return unwrapSmae(value.data);
  return value;
}

export function smaeList(value: unknown): RecordValue[] {
  const body = unwrapSmae(value);
  if (Array.isArray(body)) return body.filter(record);
  if (record(body)) {
    for (const key of ['items', 'results', 'editions', 'foods']) {
      if (Array.isArray(body[key]))
        return (body[key] as unknown[]).filter(record);
    }
  }
  throw new BadGatewayException(
    'El catálogo SMAE devolvió una lista no reconocida.',
  );
}

export function smaeOptions(value: unknown) {
  return smaeList(value).flatMap((item) => {
    const id = item.id;
    const name = item.name ?? item.foodName ?? item.title;
    if (typeof id !== 'string' || typeof name !== 'string') return [];
    return [
      {
        id,
        name,
        groupId: typeof item.groupId === 'string' ? item.groupId : null,
        subgroupId:
          typeof item.subgroupId === 'string' ? item.subgroupId : null,
      },
    ];
  });
}

const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
const aliases: Record<string, string> = {
  energykcal: 'energy_kcal',
  energiakcal: 'energy_kcal',
  proteing: 'protein_g',
  proteingrams: 'protein_g',
  proteinag: 'protein_g',
  carbohydrateg: 'carbohydrate_g',
  carbohidratosg: 'carbohydrate_g',
  fatg: 'fat_g',
  lipidosg: 'fat_g',
  grasatotalg: 'fat_g',
  grasasg: 'fat_g',
};

function nutrientCode(value: SmaeNutritionalValue): string | null {
  const code = normalize(value.code ?? '');
  if (aliases[code]) return aliases[code];
  const unit = normalize(value.unitLabel ?? '');
  const name = normalize(value.name ?? '');
  if (
    ['kcal', 'kilocalorias'].includes(unit) &&
    ['energia', 'energy', 'calorias'].includes(name)
  )
    return 'energy_kcal';
  if (['g', 'gramos', 'grams'].includes(unit)) {
    if (['proteina', 'proteinas', 'protein'].includes(name)) return 'protein_g';
    if (['carbohidratos', 'carbohydrates', 'hidratosdecarbono'].includes(name))
      return 'carbohydrate_g';
    if (['lipidos', 'grasatotal', 'grasas', 'fat', 'totalfat'].includes(name))
      return 'fat_g';
  }
  return null;
}

export function smaePortions(raw: unknown, foodId: string) {
  const data = unwrapSmae(raw) as SmaeFoodNutritionalData;
  if (!data || data.foodId !== foodId || !Array.isArray(data.portions)) {
    throw new BadGatewayException(
      'La composición SMAE no corresponde al alimento solicitado.',
    );
  }
  return data.portions.flatMap(({ portion, values }) => {
    const weight = Number(portion?.netWeightG);
    if (
      !portion?.id ||
      !Number.isFinite(weight) ||
      weight <= 0 ||
      !Array.isArray(values)
    )
      return [];
    const nutrients: Record<string, number> = {};
    for (const value of values) {
      const code = nutrientCode(value);
      const amount = Number(value.numericValue);
      if (
        code &&
        value.valueType === 'numeric' &&
        value.valueStatus === 'known' &&
        value.numericValue?.trim() &&
        Number.isFinite(amount) &&
        amount >= 0
      ) {
        nutrients[code] = amount;
      }
    }
    const required = ['energy_kcal', 'protein_g', 'carbohydrate_g', 'fat_g'];
    if (!required.every((code) => code in nutrients)) return [];
    return [
      {
        id: portion.id,
        label:
          portion.unitOriginal || portion.suggestedQuantityText || 'Porción',
        netWeightG: weight,
        nutrients,
      },
    ];
  });
}
