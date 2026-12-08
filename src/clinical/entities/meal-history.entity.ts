/**
 * AUTO-GENERATED FILE.
 *
 * Source table: meal_history
 * DO NOT EDIT MANUALLY.
 */

import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Patients } from '../../patients/patient.entity';
import { MealHistoryChanges } from './meal-history-change.entity';

@Entity('meal_history')
export class MealHistory {
  @PrimaryGeneratedColumn({
    type: 'int',
    name: 'id',
    unsigned: true,
  })
  id!: number;

  @Column({
    type: 'int',
    name: 'patient_id',
    nullable: false,
    unsigned: true,
    precision: 10,
    scale: 0,
  })
  patientId!: number;

  @Column({
    type: 'varchar',
    name: 'name',
    nullable: false,
    length: 150,
  })
  name!: string;

  @Column({
    type: 'varchar',
    name: 'meal_time',
    nullable: false,
    length: 20,
  })
  mealTime!: string;

  @Column({
    type: 'text',
    name: 'foods',
    nullable: false,
  })
  foods!: string;

  @Column({
    type: 'int',
    name: 'calories',
    nullable: false,
    unsigned: true,
    precision: 10,
    scale: 0,
  })
  calories!: number;

  @Column({
    name: 'consumed_at',
    type: 'datetime',
    precision: 6,
  })
  consumedAt!: Date;

  @Column({
    name: 'prescribed_diet_meal_id',
    type: 'int',
    unsigned: true,
    nullable: true,
  })
  prescribedDietMealId!: number | null;

  @Column({
    type: 'text',
    name: 'notes',
    nullable: true,
  })
  notes!: string | null;

  @Column({
    type: 'datetime',
    name: 'created_at',
    nullable: false,
    default: () => 'CURRENT_TIMESTAMP(6)',
  })
  createdAt!: Date;

  @Column({
    type: 'datetime',
    name: 'updated_at',
    nullable: false,
    default: () => 'CURRENT_TIMESTAMP(6)',
  })
  updatedAt!: Date;

  @Column({
    type: 'datetime',
    name: 'deleted_at',
    nullable: true,
  })
  deletedAt!: Date | null;

  @ManyToOne(() => Patients, (patients) => patients.mealHistory)
  @JoinColumn({
    name: 'patient_id',
    referencedColumnName: 'id',
  })
  patient!: Patients;

  @OneToMany(
    () => MealHistoryChanges,
    (mealHistoryChanges) => mealHistoryChanges.mealHistory,
  )
  mealHistoryChanges!: MealHistoryChanges[];

  consumedFoods?: import('./meal-history-food.entity').MealHistoryFood[];
}
