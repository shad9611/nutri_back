/**
 * AUTO-GENERATED FILE.
 *
 * Source table: meal_history
 * DO NOT EDIT MANUALLY.
 */

import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Patients } from '../../patients/patient.entity';
import { MealHistoryChanges } from './meal-history-change.entity';

@Entity('meal_history')
@Index('IDX_meal_history_patient', ['patientId'])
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
  })
  calories!: number;

  @Column({
    type: 'text',
    name: 'notes',
    nullable: true,
  })
  notes!: string | null;

  @Column({
    type: 'datetime',
    precision: 6,
    name: 'created_at',
    nullable: false,
    default: () => 'CURRENT_TIMESTAMP(6)',
  })
  createdAt!: Date;

  @Column({
    type: 'datetime',
    precision: 6,
    name: 'updated_at',
    nullable: false,
    default: () => 'CURRENT_TIMESTAMP(6)',
    onUpdate: 'CURRENT_TIMESTAMP(6)',
  })
  updatedAt!: Date;

  @Column({
    type: 'datetime',
    precision: 6,
    name: 'deleted_at',
    nullable: true,
  })
  deletedAt!: Date | null;

  @ManyToOne(() => Patients, (patients) => patients.mealHistory, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'patient_id',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_meal_history_patient',
  })
  patient!: Patients;

  @OneToMany(
    () => MealHistoryChanges,
    (mealHistoryChanges) => mealHistoryChanges.mealHistory,
  )
  mealHistoryChanges!: MealHistoryChanges[];
}
