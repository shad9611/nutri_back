import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('nutrition_sources')
export class NutritionSources {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ name: 'code', type: 'varchar', length: 100, unique: true })
  code!: string;

  @Column({ name: 'name', type: 'varchar', length: 200 })
  name!: string;

  @Column({ name: 'version', type: 'varchar', length: 100 })
  version!: string;

  @Column({ name: 'country', type: 'varchar', length: 100, nullable: true })
  country!: string | null;

  @Column({ name: 'published_at', type: 'date', nullable: true })
  publishedAt!: Date | null;

  @Column({
    name: 'reference_url',
    type: 'varchar',
    length: 2048,
    nullable: true,
  })
  referenceUrl!: string | null;

  @Column({ name: 'notes', type: 'text', nullable: true })
  notes!: string | null;

  @Column({
    name: 'created_at',
    type: 'datetime',
    precision: 6,
    default: () => 'CURRENT_TIMESTAMP(6)',
  })
  createdAt!: Date;
}

@Entity('food_groups')
export class FoodGroups {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ name: 'code', type: 'varchar', length: 100, unique: true })
  code!: string;

  @Column({ name: 'name', type: 'varchar', length: 150 })
  name!: string;

  @Column({ name: 'parent_id', type: 'int', unsigned: true, nullable: true })
  parentId!: number | null;

  @Column({ name: 'description', type: 'text', nullable: true })
  description!: string | null;

  @Column({
    name: 'sort_order',
    type: 'smallint',
    unsigned: true,
    default: 0,
  })
  sortOrder!: number;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;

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

@Entity('foods')
export class Foods {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ name: 'code', type: 'varchar', length: 100, unique: true })
  code!: string;

  @Column({ name: 'name', type: 'varchar', length: 200 })
  name!: string;

  @Column({ name: 'description', type: 'text', nullable: true })
  description!: string | null;

  @Column({
    name: 'food_type',
    type: 'varchar',
    length: 20,
    default: 'ingredient',
  })
  foodType!: 'ingredient' | 'prepared';

  @Column({ name: 'specifications', type: 'text', nullable: true })
  specifications!: string | null;

  @Column({ name: 'default_unit', type: 'varchar', length: 20, default: 'g' })
  defaultUnit!: string;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;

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

@Entity('food_variants')
export class FoodVariants {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ name: 'food_id', type: 'int', unsigned: true })
  foodId!: number;

  @Column({ name: 'code', type: 'varchar', length: 100, unique: true })
  code!: string;

  @Column({ name: 'name', type: 'varchar', length: 200 })
  name!: string;

  @Column({ name: 'preparation', type: 'varchar', length: 200, nullable: true })
  preparation!: string | null;

  @Column({ name: 'preparation_instructions', type: 'text', nullable: true })
  preparationInstructions!: string | null;

  @Column({
    name: 'edible_state',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  edibleState!: string | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;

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

@Entity('food_group_assignments')
export class FoodGroupAssignments {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ name: 'food_id', type: 'int', unsigned: true })
  foodId!: number;

  @Column({ name: 'food_group_id', type: 'int', unsigned: true })
  foodGroupId!: number;

  @Column({ name: 'assignment_type', type: 'varchar', length: 50 })
  assignmentType!: string;

  @Column({ name: 'source_id', type: 'int', unsigned: true, nullable: true })
  sourceId!: number | null;
}

@Entity('nutrients')
export class Nutrients {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ name: 'code', type: 'varchar', length: 100, unique: true })
  code!: string;

  @Column({ name: 'name', type: 'varchar', length: 150 })
  name!: string;

  @Column({ name: 'unit', type: 'varchar', length: 30 })
  unit!: string;

  @Column({ name: 'nutrient_type', type: 'varchar', length: 50 })
  nutrientType!: string;
}

@Entity('food_nutrient_values')
export class FoodNutrientValues {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ name: 'food_variant_id', type: 'int', unsigned: true })
  foodVariantId!: number;

  @Column({ name: 'nutrient_id', type: 'int', unsigned: true })
  nutrientId!: number;

  @Column({ name: 'amount', type: 'decimal', precision: 14, scale: 6 })
  amount!: string;

  @Column({
    name: 'basis_quantity',
    type: 'decimal',
    precision: 12,
    scale: 6,
  })
  basisQuantity!: string;

  @Column({ name: 'basis_unit', type: 'varchar', length: 20 })
  basisUnit!: string;

  @Column({ name: 'source_id', type: 'int', unsigned: true })
  sourceId!: number;
}

@Entity('food_portions')
export class FoodPortions {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ name: 'food_variant_id', type: 'int', unsigned: true })
  foodVariantId!: number;

  @Column({ name: 'code', type: 'varchar', length: 100 })
  code!: string;

  @Column({ name: 'name', type: 'varchar', length: 150 })
  name!: string;

  @Column({ name: 'quantity', type: 'decimal', precision: 12, scale: 3 })
  quantity!: string;

  @Column({ name: 'unit', type: 'varchar', length: 30 })
  unit!: string;

  @Column({
    name: 'grams_equivalent',
    type: 'decimal',
    precision: 12,
    scale: 3,
  })
  gramsEquivalent!: string;

  @Column({ name: 'is_default', type: 'boolean', default: false })
  isDefault!: boolean;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;
}

@Entity('exchange_systems')
export class ExchangeSystems {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ name: 'code', type: 'varchar', length: 100 })
  code!: string;

  @Column({ name: 'name', type: 'varchar', length: 150 })
  name!: string;

  @Column({ name: 'version', type: 'varchar', length: 100 })
  version!: string;

  @Column({ name: 'source_id', type: 'int', unsigned: true })
  sourceId!: number;

  @Column({
    name: 'status',
    type: 'enum',
    enum: ['draft', 'published', 'retired'],
    default: 'draft',
  })
  status!: 'draft' | 'published' | 'retired';

  @Column({ name: 'effective_from', type: 'date', nullable: true })
  effectiveFrom!: Date | null;

  @Column({ name: 'effective_to', type: 'date', nullable: true })
  effectiveTo!: Date | null;
}

@Entity('food_exchanges')
export class FoodExchanges {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ name: 'exchange_system_id', type: 'int', unsigned: true })
  exchangeSystemId!: number;

  @Column({ name: 'food_group_id', type: 'int', unsigned: true })
  foodGroupId!: number;

  @Column({ name: 'code', type: 'varchar', length: 100 })
  code!: string;

  @Column({ name: 'name', type: 'varchar', length: 150 })
  name!: string;

  @Column({ name: 'description', type: 'text', nullable: true })
  description!: string | null;

  @Column({
    name: 'reference_quantity_g',
    type: 'decimal',
    precision: 12,
    scale: 3,
  })
  referenceQuantityG!: string;
}

@Entity('food_exchange_items')
export class FoodExchangeItems {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ name: 'food_exchange_id', type: 'int', unsigned: true })
  foodExchangeId!: number;

  @Column({ name: 'food_variant_id', type: 'int', unsigned: true })
  foodVariantId!: number;

  @Column({ name: 'quantity_g', type: 'decimal', precision: 12, scale: 3 })
  quantityG!: string;

  @Column({
    name: 'food_portion_id',
    type: 'int',
    unsigned: true,
    nullable: true,
  })
  foodPortionId!: number | null;

  @Column({ name: 'notes', type: 'text', nullable: true })
  notes!: string | null;
}
