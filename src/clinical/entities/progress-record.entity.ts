/**
 * AUTO-GENERATED FILE.
 *
 * Source table: progress_records
 * DO NOT EDIT MANUALLY.
 */

import { Patients } from '../../patients/patient.entity';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('progress_records')
@Index('IDX_progress_patient_date', ['patientId', 'recordDate'])
export class ProgressRecords {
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
    type: 'date',
    name: 'record_date',
    nullable: false,
  })
  recordDate!: Date;

  @Column({
    type: 'decimal',
    name: 'weight',
    nullable: false,
    precision: 5,
    scale: 2,
  })
  weight!: number;

  @Column({
    type: 'int',
    name: 'calories_consumed',
    nullable: true,
    unsigned: true,
  })
  caloriesConsumed!: number | null;

  @Column({
    type: 'int',
    name: 'calories_target',
    nullable: true,
    unsigned: true,
  })
  caloriesTarget!: number | null;

  @Column({
    type: 'tinyint',
    name: 'satisfaction_level',
    nullable: true,
    unsigned: true,
  })
  satisfactionLevel!: number | null;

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
    name: 'deleted_at',
    nullable: true,
  })
  deletedAt!: Date | null;

  @ManyToOne(() => Patients, (patients) => patients.progressRecords, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'patient_id',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_progress_patient',
  })
  patient!: Patients;
}
