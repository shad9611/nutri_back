import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('diet_meal_items')
export class DietMealItems {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ name: 'diet_meal_id', type: 'int', unsigned: true })
  dietMealId!: number;

  @Column({ name: 'food_variant_id', type: 'int', unsigned: true })
  foodVariantId!: number;

  @Column({
    name: 'food_portion_id',
    type: 'int',
    unsigned: true,
    nullable: true,
  })
  foodPortionId!: number | null;

  @Column({ name: 'quantity', type: 'decimal', precision: 12, scale: 3 })
  quantity!: string;

  @Column({ name: 'unit', type: 'varchar', length: 30 })
  unit!: string;

  @Column({
    name: 'quantity_grams',
    type: 'decimal',
    precision: 12,
    scale: 3,
  })
  quantityGrams!: string;

  @Column({
    name: 'exchange_item_id',
    type: 'int',
    unsigned: true,
    nullable: true,
  })
  exchangeItemId!: number | null;

  @Column({ name: 'notes', type: 'text', nullable: true })
  notes!: string | null;

  @Column({
    name: 'sort_order',
    type: 'smallint',
    unsigned: true,
    default: 0,
  })
  sortOrder!: number;

  @Column({
    name: 'created_at',
    type: 'datetime',
    precision: 6,
    default: () => 'CURRENT_TIMESTAMP(6)',
  })
  createdAt!: Date;

  @Column({
    name: 'updated_at',
    type: 'datetime',
    precision: 6,
    default: () => 'CURRENT_TIMESTAMP(6)',
    onUpdate: 'CURRENT_TIMESTAMP(6)',
  })
  updatedAt!: Date;
}

@Entity('diet_nutrition_targets')
export class DietNutritionTargets {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ name: 'diet_id', type: 'int', unsigned: true, unique: true })
  dietId!: number;

  @Column({
    name: 'requirement_calculation_id',
    type: 'int',
    unsigned: true,
    nullable: true,
  })
  requirementCalculationId!: number | null;

  @Column({ name: 'energy_kcal', type: 'decimal', precision: 12, scale: 2 })
  energyKcal!: string;

  @Column({
    name: 'protein_percentage',
    type: 'decimal',
    precision: 5,
    scale: 2,
  })
  proteinPercentage!: string;

  @Column({
    name: 'carbohydrate_percentage',
    type: 'decimal',
    precision: 5,
    scale: 2,
  })
  carbohydratePercentage!: string;

  @Column({
    name: 'fat_percentage',
    type: 'decimal',
    precision: 5,
    scale: 2,
  })
  fatPercentage!: string;

  @Column({
    name: 'protein_grams_target',
    type: 'decimal',
    precision: 12,
    scale: 3,
  })
  proteinGramsTarget!: string;

  @Column({
    name: 'carbohydrate_grams_target',
    type: 'decimal',
    precision: 12,
    scale: 3,
  })
  carbohydrateGramsTarget!: string;

  @Column({
    name: 'fat_grams_target',
    type: 'decimal',
    precision: 12,
    scale: 3,
  })
  fatGramsTarget!: string;

  @Column({ name: 'calculation_method', type: 'varchar', length: 100 })
  calculationMethod!: string;

  @Column({
    name: 'created_at',
    type: 'datetime',
    precision: 6,
    default: () => 'CURRENT_TIMESTAMP(6)',
  })
  createdAt!: Date;
}

@Entity('diet_item_nutrient_snapshots')
export class DietItemNutrientSnapshots {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ name: 'diet_meal_item_id', type: 'int', unsigned: true })
  dietMealItemId!: number;

  @Column({ name: 'nutrient_id', type: 'int', unsigned: true })
  nutrientId!: number;

  @Column({ name: 'amount', type: 'decimal', precision: 14, scale: 6 })
  amount!: string;

  @Column({ name: 'source_id', type: 'int', unsigned: true })
  sourceId!: number;
}
