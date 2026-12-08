/**
 * AUTO-GENERATED FILE.
 *
 * Source table: patients
 * DO NOT EDIT MANUALLY.
 */

import {
  Column,
  Entity,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { MealHistory } from '../clinical/entities/meal-history.entity';
import { Diets } from '../clinical/entities/diet.entity';
import { ProgressRecords } from '../clinical/entities/progress-record.entity';
import { PatientNutritionConfig } from '../clinical/entities/patient-nutrition-config.entity';

@Entity('patients')
export class Patients {
  @PrimaryGeneratedColumn({
    type: 'int',
    name: 'id',
    unsigned: true,
  })
  id!: number;

  @Column({
    type: 'int',
    name: 'user_id',
    nullable: true,
    unsigned: true,
    unique: true,
  })
  userId!: number | null;

  @Column({
    type: 'varchar',
    name: 'name',
    nullable: false,
    length: 150,
  })
  name!: string;

  @Column({
    type: 'varchar',
    name: 'email',
    nullable: false,
    length: 254,
  })
  email!: string;

  @Column({
    type: 'varchar',
    name: 'phone',
    nullable: false,
    length: 30,
  })
  phone!: string;

  @Column({
    type: 'tinyint',
    name: 'age',
    nullable: false,
    unsigned: true,
    precision: 3,
    scale: 0,
  })
  age!: number;

  @Column({
    type: 'enum',
    name: 'gender',
    nullable: false,
    enum: ['female', 'male', 'other'],
  })
  gender!: 'female' | 'male' | 'other';

  @Column({
    type: 'decimal',
    name: 'height',
    nullable: true,
    precision: 5,
    scale: 2,
  })
  height!: number | null;

  @Column({
    type: 'decimal',
    name: 'weight',
    nullable: true,
    precision: 5,
    scale: 2,
  })
  weight!: number | null;

  @Column({
    type: 'varchar',
    name: 'objective',
    nullable: true,
    length: 500,
  })
  objective!: string | null;

  @Column({
    type: 'text',
    name: 'medical_history',
    nullable: true,
  })
  medicalHistory!: string | null;

  @Column({
    type: 'text',
    name: 'allergies',
    nullable: true,
  })
  allergies!: string | null;

  @Column({
    type: 'enum',
    name: 'status',
    nullable: false,
    enum: ['active', 'inactive'],
    default: 'active',
  })
  status!: 'active' | 'inactive';

  @Column({
    type: 'tinyint',
    name: 'active_diet_plan',
    nullable: false,
    precision: 3,
    scale: 0,
    default: '0',
  })
  activeDietPlan!: number;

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
  deletedAt!: Date;

  @OneToMany(() => Diets, (diets) => diets.patient)
  diets!: Diets[];

  @OneToMany(() => MealHistory, (mealHistory) => mealHistory.patient)
  mealHistory!: MealHistory[];

  @OneToMany(
    () => ProgressRecords,
    (progressRecords) => progressRecords.patient,
  )
  progressRecords!: ProgressRecords[];

  @OneToOne(
    () => PatientNutritionConfig,
    (nutritionConfig) => nutritionConfig.patient,
  )
  nutritionConfig!: PatientNutritionConfig;
}
