import 'reflect-metadata';
import dataSource from '../data-source';
import {
  FoodGroupAssignments,
  FoodGroups,
  FoodNutrientValues,
  FoodPortions,
  FoodVariants,
  Foods,
  NutritionSources,
  Nutrients,
} from '../../clinical/entities/nutrition-catalog.entity';

const DEMO_SOURCE = {
  code: 'NUTRITRACK_DEMO_SYNTHETIC',
  name: 'NutriTrack - datos sintéticos de demostración',
  version: '1.0',
  country: 'MX',
  notes:
    'Valores sintéticos para pruebas de software. No son datos oficiales SMAE ni deben utilizarse para atención clínica.',
};

const DEMO_GROUPS = [
  { code: 'DEMO_FRUITS', name: 'Frutas' },
  { code: 'DEMO_VEGETABLES', name: 'Verduras' },
  { code: 'DEMO_GRAINS', name: 'Cereales y tubérculos' },
  { code: 'DEMO_LEGUMES', name: 'Leguminosas' },
  { code: 'DEMO_ANIMAL_FOODS', name: 'Alimentos de origen animal' },
  { code: 'DEMO_FATS', name: 'Grasas y aceites' },
] as const;

const DEMO_NUTRIENTS = [
  {
    code: 'energy_kcal',
    name: 'Energía',
    unit: 'kcal',
    nutrientType: 'energy',
  },
  {
    code: 'protein_g',
    name: 'Proteína',
    unit: 'g',
    nutrientType: 'macronutrient',
  },
  {
    code: 'carbohydrate_g',
    name: 'Carbohidratos',
    unit: 'g',
    nutrientType: 'macronutrient',
  },
  {
    code: 'fat_g',
    name: 'Grasa total',
    unit: 'g',
    nutrientType: 'macronutrient',
  },
  { code: 'fiber_g', name: 'Fibra', unit: 'g', nutrientType: 'fiber' },
  { code: 'sugars_g', name: 'Azúcares', unit: 'g', nutrientType: 'sugar' },
  { code: 'water_ml', name: 'Agua', unit: 'ml', nutrientType: 'water' },
  { code: 'sodium_mg', name: 'Sodio', unit: 'mg', nutrientType: 'mineral' },
] as const;

const DEMO_FOODS = [
  {
    code: 'DEMO-APPLE-RAW',
    name: 'Manzana cruda (demo)',
    description: 'Registro sintético de demostración, no clínico.',
    groupCode: 'DEMO_FRUITS',
    variant: {
      code: 'DEMO-APPLE-RAW-001',
      name: 'Cruda, con cáscara',
      preparation: 'Cruda',
      edibleState: 'Con cáscara',
    },
    portion: {
      code: 'piece-medium',
      name: 'Pieza mediana',
      quantity: 1,
      grams: 180,
    },
    values: {
      energy_kcal: 52,
      protein_g: 0.3,
      carbohydrate_g: 13.8,
      fat_g: 0.2,
      fiber_g: 2.4,
      sugars_g: 10.4,
      water_ml: 85.6,
      sodium_mg: 1,
    },
  },
  {
    code: 'DEMO-CORN-TORTILLA',
    name: 'Tortilla de maíz (demo)',
    description: 'Registro sintético de demostración, no clínico.',
    groupCode: 'DEMO_GRAINS',
    variant: {
      code: 'DEMO-CORN-TORTILLA-001',
      name: 'Preparada, simple',
      preparation: 'Cocida',
      edibleState: 'Lista para consumo',
    },
    portion: { code: 'piece', name: 'Pieza', quantity: 1, grams: 30 },
    values: {
      energy_kcal: 218,
      protein_g: 5.7,
      carbohydrate_g: 44.6,
      fat_g: 2.9,
      fiber_g: 6.3,
      sugars_g: 1.2,
      water_ml: 45.0,
      sodium_mg: 20,
    },
  },
  {
    code: 'DEMO-BLACK-BEANS',
    name: 'Frijol negro cocido (demo)',
    description: 'Registro sintético de demostración, no clínico.',
    groupCode: 'DEMO_LEGUMES',
    variant: {
      code: 'DEMO-BLACK-BEANS-001',
      name: 'Cocido, escurrido',
      preparation: 'Cocido',
      edibleState: 'Escurrido',
    },
    portion: { code: 'half-cup', name: 'Media taza', quantity: 0.5, grams: 86 },
    values: {
      energy_kcal: 132,
      protein_g: 8.9,
      carbohydrate_g: 23.7,
      fat_g: 0.5,
      fiber_g: 8.7,
      sugars_g: 0.3,
      water_ml: 65.0,
      sodium_mg: 2,
    },
  },
  {
    code: 'DEMO-CHICKEN-BREAST',
    name: 'Pechuga de pollo cocida (demo)',
    description: 'Registro sintético de demostración, no clínico.',
    groupCode: 'DEMO_ANIMAL_FOODS',
    variant: {
      code: 'DEMO-CHICKEN-BREAST-001',
      name: 'Cocida, sin piel',
      preparation: 'Cocida',
      edibleState: 'Sin piel',
    },
    portion: {
      code: 'small-fillet',
      name: 'Filete pequeño',
      quantity: 1,
      grams: 90,
    },
    values: {
      energy_kcal: 165,
      protein_g: 31.0,
      carbohydrate_g: 0,
      fat_g: 3.6,
      fiber_g: 0,
      sugars_g: 0,
      water_ml: 65.0,
      sodium_mg: 74,
    },
  },
  {
    code: 'DEMO-AVOCADO',
    name: 'Aguacate crudo (demo)',
    description: 'Registro sintético de demostración, no clínico.',
    groupCode: 'DEMO_FATS',
    variant: {
      code: 'DEMO-AVOCADO-001',
      name: 'Crudo, pulpa',
      preparation: 'Crudo',
      edibleState: 'Pulpa',
    },
    portion: {
      code: 'quarter-piece',
      name: 'Un cuarto de pieza',
      quantity: 0.25,
      grams: 50,
    },
    values: {
      energy_kcal: 160,
      protein_g: 2.0,
      carbohydrate_g: 8.5,
      fat_g: 14.7,
      fiber_g: 6.7,
      sugars_g: 0.7,
      water_ml: 73.2,
      sodium_mg: 7,
    },
  },
] as const;

async function seedCatalog(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'The synthetic nutrition catalog seed cannot run in production.',
    );
  }
  const missingDatabaseConfig = [
    'MYSQL_HOST',
    'MYSQL_USER',
    'MYSQL_DATABASE',
  ].filter((key) => !process.env[key]?.trim());
  if (missingDatabaseConfig.length > 0) {
    throw new Error(
      `Missing required database environment variables: ${missingDatabaseConfig.join(', ')}. Configure them in api/.env or the shell environment.`,
    );
  }
  await dataSource.initialize();
  try {
    await dataSource.transaction(async (manager) => {
      const sourceRepository = manager.getRepository(NutritionSources);
      let source = await sourceRepository.findOneBy({ code: DEMO_SOURCE.code });
      if (!source) {
        source = await sourceRepository.save(
          sourceRepository.create(DEMO_SOURCE),
        );
      }

      const groupRepository = manager.getRepository(FoodGroups);
      const groupIds = new Map<string, number>();
      for (const input of DEMO_GROUPS) {
        let group = await groupRepository.findOneBy({ code: input.code });
        if (!group) {
          group = await groupRepository.save(
            groupRepository.create({
              ...input,
              parentId: null,
              description:
                'Grupo ilustrativo de la semilla sintética NutriTrack.',
              sortOrder: DEMO_GROUPS.indexOf(input),
              isActive: true,
            }),
          );
        }
        groupIds.set(input.code, group.id);
      }

      const nutrientRepository = manager.getRepository(Nutrients);
      const nutrientIds = new Map<string, number>();
      for (const input of DEMO_NUTRIENTS) {
        let nutrient = await nutrientRepository.findOneBy({
          code: input.code,
        });
        if (!nutrient) {
          nutrient = await nutrientRepository.save(
            nutrientRepository.create(input),
          );
        }
        nutrientIds.set(input.code, nutrient.id);
      }

      const foodRepository = manager.getRepository(Foods);
      const variantRepository = manager.getRepository(FoodVariants);
      const assignmentRepository = manager.getRepository(FoodGroupAssignments);
      const valueRepository = manager.getRepository(FoodNutrientValues);
      const portionRepository = manager.getRepository(FoodPortions);

      for (const input of DEMO_FOODS) {
        let food = await foodRepository.findOneBy({ code: input.code });
        if (!food) {
          food = await foodRepository.save(
            foodRepository.create({
              code: input.code,
              name: input.name,
              description: input.description,
              defaultUnit: 'g',
              isActive: true,
            }),
          );
        }

        let variant = await variantRepository.findOneBy({
          code: input.variant.code,
        });
        if (!variant) {
          variant = await variantRepository.save(
            variantRepository.create({
              foodId: food.id,
              ...input.variant,
              isActive: true,
            }),
          );
        }

        const foodGroupId = groupIds.get(input.groupCode);
        if (foodGroupId === undefined) {
          throw new Error(`Seed group not found: ${input.groupCode}`);
        }
        const assignment = await assignmentRepository.findOne({
          where: {
            foodId: food.id,
            foodGroupId,
            assignmentType: 'demo',
          },
        });
        if (!assignment) {
          await assignmentRepository.save(
            assignmentRepository.create({
              foodId: food.id,
              foodGroupId,
              assignmentType: 'demo',
              sourceId: source.id,
            }),
          );
        }

        for (const [nutrientCode, amount] of Object.entries(input.values)) {
          const nutrientId = nutrientIds.get(nutrientCode);
          if (nutrientId === undefined) {
            throw new Error(`Seed nutrient not found: ${nutrientCode}`);
          }
          const value = await valueRepository.findOne({
            where: {
              foodVariantId: variant.id,
              nutrientId,
              sourceId: source.id,
            },
          });
          if (!value) {
            await valueRepository.save(
              valueRepository.create({
                foodVariantId: variant.id,
                nutrientId,
                amount: String(amount),
                basisQuantity: '100',
                basisUnit: 'g',
                sourceId: source.id,
              }),
            );
          }
        }

        const portion = await portionRepository.findOne({
          where: { foodVariantId: variant.id, code: input.portion.code },
        });
        if (!portion) {
          await portionRepository.save(
            portionRepository.create({
              foodVariantId: variant.id,
              code: input.portion.code,
              name: input.portion.name,
              quantity: String(input.portion.quantity),
              unit: 'piece',
              gramsEquivalent: String(input.portion.grams),
              isDefault: true,
              isActive: true,
            }),
          );
        }
      }
    });
    console.log('Synthetic nutrition catalog seed completed.');
  } finally {
    await dataSource.destroy();
  }
}

void seedCatalog().catch((error: unknown) => {
  console.error('Failed to seed synthetic nutrition catalog:', error);
  process.exitCode = 1;
});
