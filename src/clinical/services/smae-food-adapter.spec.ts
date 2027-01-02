import { BadGatewayException } from '@nestjs/common';
import { smaeOptions, smaePortions } from './smae-food-adapter';

const value = (code: string, numericValue: string) => ({
  code,
  numericValue,
  name: code,
  unitLabel: null,
  valueType: 'numeric',
  valueStatus: 'known',
});
const data = {
  foodId: 'food',
  portions: [
    {
      portion: { id: 'portion', netWeightG: '50', unitOriginal: 'Pieza' },
      values: [
        value('energy_kcal', '100'),
        value('protein_g', '2'),
        value('carbohydrate_g', '20'),
        value('fat_g', '0'),
      ],
    },
  ],
};

describe('SMAE catalog adapter', () => {
  it('normalizes wrapped lists', () => {
    expect(
      smaeOptions({ data: { items: [{ id: '1', name: 'Fruta' }] } }),
    ).toEqual([{ id: '1', name: 'Fruta', groupId: null, subgroupId: null }]);
  });

  it('keeps known zero values and the portion weight', () => {
    expect(smaePortions({ data }, 'food')).toEqual([
      {
        id: 'portion',
        label: 'Pieza',
        netWeightG: 50,
        nutrients: {
          energy_kcal: 100,
          protein_g: 2,
          carbohydrate_g: 20,
          fat_g: 0,
        },
      },
    ]);
  });

  it('does not import incomplete composition', () => {
    const incomplete = structuredClone(data);
    incomplete.portions[0].values[0].numericValue = '';
    expect(smaePortions(incomplete, 'food')).toEqual([]);
  });

  it('rejects composition from a different food', () => {
    expect(() => smaePortions(data, 'other')).toThrow(BadGatewayException);
  });
});
