import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('measurement_definitions')
@Index('uq_measurement_definition_owner_code', ['nutritionistId', 'code'], {
  unique: true,
})
export class MeasurementDefinition {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ name: 'nutritionist_id', type: 'int', unsigned: true, nullable: true })
  nutritionistId!: number | null;

  @Column({ type: 'varchar', length: 80 })
  code!: string;

  @Column({ type: 'varchar', length: 150 })
  name!: string;

  @Column({ type: 'varchar', length: 30 })
  unit!: string;

  @Column({ name: 'required_for_calculation', type: 'boolean', default: false })
  requiredForCalculation!: boolean;

  @Column({ name: 'formula_key', type: 'varchar', length: 100, nullable: true })
  formulaKey!: string | null;

  @Column({ type: 'enum', enum: ['active', 'inactive'], default: 'active' })
  status!: 'active' | 'inactive';
}
