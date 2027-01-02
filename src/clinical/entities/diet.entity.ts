/**
 * AUTO-GENERATED FILE.
 *
 * Source table: diets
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
import { DietMeals } from './diet-meal.entity';

@Entity('diets')
@Index('IDX_diets_patient_status', ['patientId', 'status'])
export class Diets {
  @PrimaryGeneratedColumn({
    type: 'int',
    name: 'id',
    unsigned: true,
  })
  id!: number;

  @Column({
    type: 'int',
    name: 'patient_id',
    nullable: true,
    unsigned: true,
  })
  patientId!: number | null;

  @Column({
    type: 'int',
    name: 'template_id',
    nullable: true,
    unsigned: true,
  })
  templateId!: number | null;

  @Column({
    type: 'varchar',
    name: 'name',
    nullable: false,
    length: 150,
  })
  name!: string;

  @Column({
    type: 'date',
    name: 'start_date',
    nullable: false,
  })
  startDate!: Date;

  @Column({
    type: 'date',
    name: 'end_date',
    nullable: true,
  })
  endDate!: Date | null;

  @Column({
    type: 'int',
    name: 'calories',
    nullable: false,
    unsigned: true,
  })
  calories!: number;

  @Column({
    type: 'varchar',
    name: 'objective',
    nullable: true,
    length: 500,
  })
  objective!: string | null;

  @Column({
    type: 'text',
    name: 'notes',
    nullable: true,
  })
  notes!: string | null;

  @Column({
    type: 'enum',
    name: 'status',
    nullable: false,
    enum: ['draft', 'active', 'completed'],
    default: 'active',
  })
  status!: 'draft' | 'active' | 'completed';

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

  @ManyToOne(() => Patients, (patients) => patients.diets, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'patient_id',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_diets_patient',
  })
  patient!: Patients;

  @ManyToOne(() => Diets, (diets) => diets.derivedDiets, {
    onDelete: 'SET NULL',
  })
  @JoinColumn({
    name: 'template_id',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'FK_diets_template',
  })
  template!: Diets;

  @OneToMany(() => Diets, (diets) => diets.template)
  derivedDiets!: Diets[];

  @OneToMany(() => DietMeals, (dietMeals) => dietMeals.diet)
  dietMeals!: DietMeals[];
}
