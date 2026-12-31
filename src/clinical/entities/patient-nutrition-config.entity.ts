import {
  Column,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  RelationId,
} from 'typeorm';

import { Patients } from '../../patients/patient.entity';

@Entity('patient_nutrition_config')
export class PatientNutritionConfig {
  @PrimaryGeneratedColumn({
    type: 'int',
    name: 'id',
    unsigned: true,
  })
  id!: number;

  @RelationId((config: PatientNutritionConfig) => config.patient)
  patientId!: number;

  @Column({
    type: 'decimal',
    name: 'protein_percentage',
    nullable: false,
    precision: 5,
    scale: 2,
    default: 20,
  })
  proteinPercentage!: number;

  @Column({
    type: 'decimal',
    name: 'carbohydrate_percentage',
    nullable: false,
    precision: 5,
    scale: 2,
    default: 60,
  })
  carbohydratePercentage!: number;

  @Column({
    type: 'decimal',
    name: 'fat_percentage',
    nullable: false,
    precision: 5,
    scale: 2,
    default: 20,
  })
  fatPercentage!: number;

  @Column({
    type: 'decimal',
    name: 'water_ml_per_kg',
    nullable: false,
    precision: 6,
    scale: 2,
    default: 35,
  })
  waterMlPerKg!: number;

  @Column({
    type: 'decimal',
    name: 'fiber_g_per_1000_kcal',
    nullable: false,
    precision: 6,
    scale: 2,
    default: 14,
  })
  fiberGramsPer1000Kcal!: number;

  @Column({
    type: 'enum',
    name: 'energy_adjustment_type',
    nullable: false,
    enum: ['fixed', 'percentage'],
    default: 'fixed',
  })
  energyAdjustmentType!: 'fixed' | 'percentage';

  @Column({
    type: 'decimal',
    name: 'energy_adjustment_value',
    nullable: false,
    precision: 7,
    scale: 2,
    default: 0,
  })
  energyAdjustmentValue!: number;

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

  @OneToOne(() => Patients, (patient) => patient.nutritionConfig, {
    nullable: false,
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({
    name: 'patient_id',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'fk_patient_nutrition_config_patient',
  })
  patient!: Patients;
}
