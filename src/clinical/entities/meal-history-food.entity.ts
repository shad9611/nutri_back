import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('meal_history_foods')
@Index('idx_meal_history_foods_history', ['mealHistoryId'])
export class MealHistoryFood {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ name: 'meal_history_id', type: 'int', unsigned: true })
  mealHistoryId!: number;

  @Column({ name: 'catalog_food_id', type: 'char', length: 36 })
  catalogFoodId!: string;

  @Column({ name: 'catalog_edition_id', type: 'char', length: 36 })
  catalogEditionId!: string;

  @Column({
    name: 'catalog_portion_id',
    type: 'char',
    length: 36,
    nullable: true,
  })
  catalogPortionId!: string | null;

  @Column({ name: 'food_name_snapshot', type: 'varchar', length: 240 })
  foodNameSnapshot!: string;

  @Column({
    name: 'portion_snapshot',
    type: 'varchar',
    length: 240,
    nullable: true,
  })
  portionSnapshot!: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 3 })
  quantity!: string;

  @Column({ name: 'unit_snapshot', type: 'varchar', length: 50 })
  unitSnapshot!: string;

  @Column({ name: 'energy_kcal', type: 'decimal', precision: 12, scale: 3, nullable: true })
  energyKcal!: string | null;

  @Column({ name: 'protein_g', type: 'decimal', precision: 12, scale: 3, nullable: true })
  proteinGrams!: string | null;

  @Column({ name: 'carbohydrates_g', type: 'decimal', precision: 12, scale: 3, nullable: true })
  carbohydratesGrams!: string | null;

  @Column({ name: 'lipids_g', type: 'decimal', precision: 12, scale: 3, nullable: true })
  lipidsGrams!: string | null;

  @Column({ name: 'fiber_g', type: 'decimal', precision: 12, scale: 3, nullable: true })
  fiberGrams!: string | null;

  @Column({ name: 'nutritional_snapshot', type: 'json' })
  nutritionalSnapshot!: Record<string, unknown>;
}
