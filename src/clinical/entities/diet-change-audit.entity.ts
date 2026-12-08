import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('diet_change_audits')
@Index('idx_diet_change_audits_diet_changed', ['dietId', 'changedAt'])
export class DietChangeAudit {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id!: string;

  @Column({ name: 'diet_id', type: 'int', unsigned: true })
  dietId!: number;

  @Column({ name: 'changed_by_user_id', type: 'int', unsigned: true })
  changedByUserId!: number;

  @Column({ name: 'change_type', type: 'varchar', length: 50 })
  changeType!: string;

  @Column({ name: 'previous_values', type: 'json' })
  previousValues!: Record<string, unknown>;

  @Column({ name: 'new_values', type: 'json' })
  newValues!: Record<string, unknown>;

  @Column({
    name: 'changed_at',
    type: 'datetime',
    precision: 6,
    default: () => 'CURRENT_TIMESTAMP(6)',
  })
  changedAt!: Date;
}
