import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('nutritionist_settings')
export class NutritionistSettings {
  @PrimaryColumn({ name: 'nutritionist_id', type: 'int', unsigned: true })
  nutritionistId!: number;

  @Column({
    name: 'diet_edit_window_days',
    type: 'int',
    unsigned: true,
    default: 7,
  })
  dietEditWindowDays!: number;

  @Column({
    name: 'updated_at',
    type: 'datetime',
    precision: 6,
    default: () => 'CURRENT_TIMESTAMP(6)',
    onUpdate: 'CURRENT_TIMESTAMP(6)',
  })
  updatedAt!: Date;
}
