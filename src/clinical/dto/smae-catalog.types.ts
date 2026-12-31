export interface SmaeNutritionalValue {
  definitionId: string;
  code: string;
  name: string;
  unitLabel: string | null;
  valueType: 'numeric' | 'text' | 'boolean';
  numericValue: string | null;
  textValue: string | null;
  booleanValue: boolean | null;
  valueStatus: 'known' | 'not_determined' | 'not_applicable';
  originalValueText: string | null;
}

export interface SmaeFoodPortion {
  id: string;
  foodId: string;
  suggestedQuantity: string | null;
  suggestedQuantityText: string | null;
  unitId: string | null;
  unitOriginal: string | null;
  grossWeightG: string | null;
  grossWeightRoundedG: string | null;
  netWeightG: string | null;
  portionNotes: string | null;
  sortOrder: number;
}

export interface SmaePortionNutritionalData {
  portion: SmaeFoodPortion;
  values: SmaeNutritionalValue[];
}

export interface SmaeFoodNutritionalData {
  foodId: string;
  portions: SmaePortionNutritionalData[];
}
