/**
 * AUTO-GENERATED FILE.
 *
 * Source table: diet_meals
 * DO NOT EDIT MANUALLY.
 */

import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Diets } from './diet.entity';

@Entity('diet_meals')
export class DietMeals {
  @PrimaryGeneratedColumn({
    type: 'int',
    name: 'id',
    unsigned: true,
  })
  id!: number;

  @Column({
    type: 'int',
    name: 'diet_id',
    nullable: false,
    unsigned: true,
  })
  dietId!: number;

  @Column({
    type: 'varchar',
    name: 'meal_time',
    nullable: false,
    length: 20,
  })
  mealTime!: string;

  @Column({
    type: 'varchar',
    name: 'name',
    nullable: false,
    length: 150,
  })
  name!: string;

  @Column({
    type: 'text',
    name: 'foods',
    nullable: false,
  })
  foods!: string;

  @Column({ name: 'legacy_foods', type: 'text', nullable: true })
  legacyFoods!: string | null;

  @Column({
    type: 'int',
    name: 'calories',
    nullable: false,
    unsigned: true,
  })
  calories!: number;

  @Column({
    type: 'text',
    name: 'notes',
    nullable: true,
  })
  notes!: string | null;

  @Column({
    type: 'smallint',
    name: 'display_order',
    nullable: false,
    unsigned: true,
    default: '0',
  })
  displayOrder!: number;

  @ManyToOne(() => Diets, (diets) => diets.dietMeals, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'diet_id',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_diet_meals_diet',
  })
  diet!: Diets;
}
