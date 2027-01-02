import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddProfessionalLicenseReview1794000000010
  implements MigrationInterface
{
  name = 'AddProfessionalLicenseReview1794000000010';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      "ALTER TABLE `users` ADD COLUMN `license_review_note` VARCHAR(500) NULL",
    );
    await queryRunner.query(
      "ALTER TABLE `users` ADD COLUMN `license_reviewed_at` DATETIME(6) NULL",
    );
    await queryRunner.query(
      "ALTER TABLE `users` ADD COLUMN `license_reviewed_by` INT UNSIGNED NULL",
    );
    await queryRunner.query(
      "ALTER TABLE `users` ADD INDEX `IDX_users_license_review` (`role`, `professional_license_status`, `created_at`)",
    );
    await queryRunner.query(
      "ALTER TABLE `users` ADD CONSTRAINT `FK_users_license_reviewer` FOREIGN KEY (`license_reviewed_by`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE",
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      "ALTER TABLE `users` DROP FOREIGN KEY `FK_users_license_reviewer`",
    );
    await queryRunner.query(
      "ALTER TABLE `users` DROP INDEX `IDX_users_license_review`",
    );
    await queryRunner.query(
      "ALTER TABLE `users` DROP COLUMN `license_reviewed_by`",
    );
    await queryRunner.query(
      "ALTER TABLE `users` DROP COLUMN `license_reviewed_at`",
    );
    await queryRunner.query(
      "ALTER TABLE `users` DROP COLUMN `license_review_note`",
    );
  }
}
