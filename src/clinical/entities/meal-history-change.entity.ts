/**
 * AUTO-GENERATED FILE.
 *
 * Source table: meal_history_changes
 * DO NOT EDIT MANUALLY.
 */

import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { MealHistory } from './meal-history.entity';

@Entity('meal_history_changes')
export class MealHistoryChanges {
  @PrimaryGeneratedColumn({
    type: 'int',
    name: 'id',
    unsigned: true,
  })
  id!: number;

  @Column({
    type: 'int',
    name: 'meal_history_id',
    nullable: false,
    unsigned: true,
  })
  mealHistoryId!: number;

  @Column({
    type: 'varchar',
    name: 'reason',
    nullable: false,
    length: 500,
  })
  reason!: string;

  @Column({
    type: 'text',
    name: 'description',
    nullable: true,
  })
  description!: string | null;

  @Column({
    type: 'varchar',
    name: 'modified_by',
    nullable: true,
    length: 150,
  })
  modifiedBy!: string | null;

  @Column({
    type: 'datetime',
    precision: 6,
    name: 'created_at',
    nullable: false,
    default: () => 'CURRENT_TIMESTAMP(6)',
  })
  createdAt!: Date;

  @ManyToOne(() => MealHistory, (mealHistory) => mealHistory.mealHistoryChanges, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'meal_history_id',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_meal_history_changes_meal',
  })
  mealHistory!: MealHistory;
}
