/**
 * AUTO-GENERATED FILE.
 *
 * Source table: diets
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
import { DietMeals } from './diet-meal.entity';

@Entity('diets')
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
    precision: 10,
    scale: 0,
  })
  patientId!: number | null;

  @Column({
    type: 'int',
    name: 'template_id',
    nullable: true,
    unsigned: true,
    precision: 10,
    scale: 0,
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
    precision: 10,
    scale: 0,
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
    default: 'draft',
  })
  status!: 'draft' | 'active' | 'completed';

  @Column({
    type: 'datetime',
    name: 'published_at',
    nullable: true,
    precision: 6,
  })
  publishedAt!: Date | null;

  @Column({
    type: 'datetime',
    name: 'editable_until',
    nullable: true,
    precision: 6,
  })
  editableUntil!: Date | null;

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

  @ManyToOne(() => Patients, (patients) => patients.diets)
  @JoinColumn({
    name: 'patient_id',
    referencedColumnName: 'id',
  })
  patient!: Patients;

  @ManyToOne(() => Diets, (diets) => diets.derivedDiets)
  @JoinColumn({
    name: 'template_id',
    referencedColumnName: 'id',
  })
  template!: Diets;

  @OneToMany(() => Diets, (diets) => diets.template)
  derivedDiets!: Diets[];

  @OneToMany(() => DietMeals, (dietMeals) => dietMeals.diet)
  dietMeals!: DietMeals[];
}
