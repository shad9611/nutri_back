import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddFoodPreparationDetails1794000000008 implements MigrationInterface {
  name = 'AddFoodPreparationDetails1794000000008';

  async up(runner: QueryRunner): Promise<void> {
    await runner.query(
      "ALTER TABLE foods ADD COLUMN food_type VARCHAR(20) NOT NULL DEFAULT 'ingredient', ADD COLUMN specifications TEXT NULL",
    );
    await runner.query(
      'ALTER TABLE food_variants ADD COLUMN preparation_instructions TEXT NULL',
    );
  }

  async down(runner: QueryRunner): Promise<void> {
    await runner.query(
      'ALTER TABLE food_variants DROP COLUMN preparation_instructions',
    );
    await runner.query(
      'ALTER TABLE foods DROP COLUMN specifications, DROP COLUMN food_type',
    );
  }
}
