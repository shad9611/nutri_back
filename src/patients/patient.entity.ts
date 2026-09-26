import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { PatientGender, PatientStatus } from './patient.enums';

@Entity({ name: 'patients' })
@Index('IDX_patients_status_created_at', ['status', 'createdAt'])
@Index('IDX_patients_name', ['name'])
export class Patient {
  @PrimaryGeneratedColumn('increment', { type: 'int', unsigned: true })
  id!: number;

  @Column({
    name: 'legacy_id',
    type: 'char',
    length: 36,
    nullable: true,
    unique: true,
  })
  legacyId!: string | null;

  @Column({ type: 'varchar', length: 150 })
  name!: string;

  @Column({ type: 'varchar', length: 254, unique: true })
  email!: string;

  @Column({ type: 'varchar', length: 30 })
  phone!: string;

  @Column({ type: 'tinyint', unsigned: true })
  age!: number;

  @Column({ type: 'enum', enum: PatientGender })
  gender!: PatientGender;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  height!: string | null;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  weight!: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  objective!: string | null;

  @Column({ name: 'medical_history', type: 'text', nullable: true })
  medicalHistory!: string | null;

  @Column({ type: 'text', nullable: true })
  allergies!: string | null;

  @Column({ type: 'enum', enum: PatientStatus, default: PatientStatus.ACTIVE })
  status!: PatientStatus;

  @Column({ name: 'active_diet_plan', type: 'boolean', default: false })
  activeDietPlan!: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 6 })
  updatedAt!: Date;

  @DeleteDateColumn({
    name: 'deleted_at',
    type: 'datetime',
    precision: 6,
    nullable: true,
  })
  deletedAt!: Date | null;
}
