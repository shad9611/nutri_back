import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDietMealLegacyFoods1794000000005 implements MigrationInterface {
  name = 'AddDietMealLegacyFoods1794000000005';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE diet_meals ADD COLUMN legacy_foods TEXT NULL',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE diet_meals DROP COLUMN legacy_foods');
  }
}
