import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('progress_measurements')
@Index(
  'uq_progress_measurement_record_definition',
  ['progressRecordId', 'measurementDefinitionId'],
  { unique: true },
)
export class ProgressMeasurement {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id!: string;

  @Column({ name: 'progress_record_id', type: 'int', unsigned: true })
  progressRecordId!: number;

  @Column({
    name: 'measurement_definition_id',
    type: 'int',
    unsigned: true,
  })
  measurementDefinitionId!: number;

  @Column({ type: 'decimal', precision: 12, scale: 3 })
  value!: string;

  @Column({ name: 'unit_snapshot', type: 'varchar', length: 30 })
  unitSnapshot!: string;
}
