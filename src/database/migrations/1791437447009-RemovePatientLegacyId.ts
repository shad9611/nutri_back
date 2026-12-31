import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemovePatientLegacyId1791437447009 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'DROP INDEX `IDX_ff4ef7921a423961dc09b93b21` ON `patients`',
    );
    await queryRunner.query('ALTER TABLE `patients` DROP COLUMN `legacy_id`');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE `patients` ADD `legacy_id` char(36) NULL',
    );
    await queryRunner.query(
      'CREATE UNIQUE INDEX `IDX_ff4ef7921a423961dc09b93b21` ON `patients` (`legacy_id`)',
    );
  }
}
