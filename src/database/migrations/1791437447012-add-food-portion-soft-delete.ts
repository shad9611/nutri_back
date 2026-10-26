import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddFoodPortionSoftDelete1791437447012 implements MigrationInterface {
  name = 'AddFoodPortionSoftDelete1791437447012';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE food_portions
      ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE food_portions
      DROP COLUMN is_active
    `);
  }
}
