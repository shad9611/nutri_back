import { MigrationInterface, QueryRunner } from 'typeorm';

export class PatientIdAutoIncrement1760210000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE `patients` DROP PRIMARY KEY');
    await queryRunner.query(
      'ALTER TABLE `patients` CHANGE `id` `legacy_id` char(36) NOT NULL',
    );
    await queryRunner.query(
      'ALTER TABLE `patients` ADD `id` int UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY FIRST',
    );
    await queryRunner.query(
      'ALTER TABLE `patients` ADD UNIQUE INDEX `UQ_patients_legacy_id` (`legacy_id`)',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE `patients` DROP PRIMARY KEY');
    await queryRunner.query(
      'ALTER TABLE `patients` DROP INDEX `UQ_patients_legacy_id`',
    );
    await queryRunner.query('ALTER TABLE `patients` DROP COLUMN `id`');
    await queryRunner.query(
      'ALTER TABLE `patients` CHANGE `legacy_id` `id` char(36) NOT NULL PRIMARY KEY',
    );
  }
}
