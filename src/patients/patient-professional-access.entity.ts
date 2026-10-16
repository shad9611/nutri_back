import { Column, Entity, PrimaryColumn } from 'typeorm';

export type PatientPermission = 'owner' | 'editor' | 'reader';

@Entity('patient_professional_access')
export class PatientProfessionalAccess {
  @PrimaryColumn({ name: 'patient_id', type: 'int', unsigned: true })
  patientId!: number;

  @PrimaryColumn({
    name: 'professional_user_id',
    type: 'int',
    unsigned: true,
  })
  professionalUserId!: number;

  @Column({
    name: 'permission',
    type: 'enum',
    enum: ['owner', 'editor', 'reader'],
  })
  permission!: PatientPermission;

  @Column({
    name: 'granted_by_user_id',
    type: 'int',
    unsigned: true,
    nullable: true,
  })
  grantedByUserId!: number | null;

  @Column({
    name: 'created_at',
    type: 'datetime',
    precision: 6,
    default: () => 'CURRENT_TIMESTAMP(6)',
  })
  createdAt!: Date;

  @Column({
    name: 'updated_at',
    type: 'datetime',
    precision: 6,
    default: () => 'CURRENT_TIMESTAMP(6)',
    onUpdate: 'CURRENT_TIMESTAMP(6)',
  })
  updatedAt!: Date;
}
