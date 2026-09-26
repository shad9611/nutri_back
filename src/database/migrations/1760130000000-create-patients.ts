import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

export class CreatePatients1760130000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'patients',
        columns: [
          { name: 'id', type: 'char', length: '36', isPrimary: true },
          { name: 'name', type: 'varchar', length: '150' },
          { name: 'email', type: 'varchar', length: '254', isUnique: true },
          { name: 'phone', type: 'varchar', length: '30' },
          { name: 'age', type: 'tinyint', unsigned: true },
          { name: 'gender', type: 'enum', enum: ['female', 'male', 'other'] },
          {
            name: 'height',
            type: 'decimal',
            precision: 5,
            scale: 2,
            isNullable: true,
          },
          {
            name: 'weight',
            type: 'decimal',
            precision: 5,
            scale: 2,
            isNullable: true,
          },
          {
            name: 'objective',
            type: 'varchar',
            length: '500',
            isNullable: true,
          },
          { name: 'medical_history', type: 'text', isNullable: true },
          { name: 'allergies', type: 'text', isNullable: true },
          {
            name: 'status',
            type: 'enum',
            enum: ['active', 'inactive'],
            default: "'active'",
          },
          { name: 'active_diet_plan', type: 'boolean', default: false },
          {
            name: 'created_at',
            type: 'datetime',
            precision: 6,
            default: 'CURRENT_TIMESTAMP(6)',
          },
          {
            name: 'updated_at',
            type: 'datetime',
            precision: 6,
            default: 'CURRENT_TIMESTAMP(6)',
            onUpdate: 'CURRENT_TIMESTAMP(6)',
          },
          {
            name: 'deleted_at',
            type: 'datetime',
            precision: 6,
            isNullable: true,
          },
        ],
      }),
    );
    await queryRunner.createIndex(
      'patients',
      new TableIndex({
        name: 'IDX_patients_status_created_at',
        columnNames: ['status', 'created_at'],
      }),
    );
    await queryRunner.createIndex(
      'patients',
      new TableIndex({ name: 'IDX_patients_name', columnNames: ['name'] }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('patients');
  }
}
