import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('patient_assignments')
@Index('uq_patient_assignments_active_patient', ['activePatientId'], {
  unique: true,
})
@Index('idx_patient_assignments_nutritionist_status', [
  'nutritionistId',
  'status',
])
export class PatientAssignment {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ name: 'patient_id', type: 'int', unsigned: true })
  patientId!: number;

  @Column({ name: 'nutritionist_id', type: 'int', unsigned: true })
  nutritionistId!: number;

  @Column({ type: 'enum', enum: ['active', 'ended'], default: 'active' })
  status!: 'active' | 'ended';

  @Column({
    name: 'active_patient_id',
    type: 'int',
    unsigned: true,
    nullable: true,
    insert: false,
    update: false,
  })
  activePatientId!: number | null;

  @Column({
    name: 'assigned_at',
    type: 'datetime',
    precision: 6,
    default: () => 'CURRENT_TIMESTAMP(6)',
  })
  assignedAt!: Date;

  @Column({ name: 'ended_at', type: 'datetime', precision: 6, nullable: true })
  endedAt!: Date | null;
}
