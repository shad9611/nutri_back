import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddPhoneAndSpecialtyToUsers1791437447010
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumns('users', [
      new TableColumn({
        name: 'phone',
        type: 'varchar',
        length: '30',
        isNullable: true,
      }),
      new TableColumn({
        name: 'specialty',
        type: 'varchar',
        length: '120',
        isNullable: true,
      }),
    ]);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('users', 'specialty');
    await queryRunner.dropColumn('users', 'phone');
  }
}
