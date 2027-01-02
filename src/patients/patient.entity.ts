/**
 * AUTO-GENERATED FILE.
 *
 * Source table: patients
 * DO NOT EDIT MANUALLY.
 */

import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { MealHistory } from '../clinical/entities/meal-history.entity';
import { Diets } from '../clinical/entities/diet.entity';
import { ProgressRecords } from '../clinical/entities/progress-record.entity';
import { PatientNutritionConfig } from '../clinical/entities/patient-nutrition-config.entity';
import { User } from '../users/user.entity';

@Entity('patients')
@Index('UQ_patients_nutritionist_email', ['nutritionistId', 'email'], {
  unique: true,
})
@Index('UQ_patients_unassigned_email', ['unassignedEmail'], { unique: true })
@Index('IDX_patients_nutritionist_status_created_at', [
  'nutritionistId',
  'status',
  'createdAt',
])
@Index('IDX_patients_status_created_at', ['status', 'createdAt'])
@Index('IDX_patients_name', ['name'])
export class Patients {
  @PrimaryGeneratedColumn({
    type: 'int',
    name: 'id',
    unsigned: true,
  })
  id!: number;

  @Column({
    name: 'nutritionist_id',
    type: 'int',
    unsigned: true,
    nullable: true,
  })
  nutritionistId!: number | null;

  @Column({
    name: 'unassigned_email',
    type: 'varchar',
    length: 254,
    nullable: true,
    asExpression: 'CASE WHEN nutritionist_id IS NULL THEN email ELSE NULL END',
    generatedType: 'VIRTUAL',
    insert: false,
    update: false,
    select: false,
  })
  unassignedEmail!: string | null;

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
    type: 'boolean',
    name: 'active_diet_plan',
    nullable: false,
    default: false,
  })
  activeDietPlan!: number;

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

  @ManyToOne(() => User, (user) => user.patients, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'nutritionist_id' })
  nutritionist!: User | null;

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
