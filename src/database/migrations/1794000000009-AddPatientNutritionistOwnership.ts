import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPatientNutritionistOwnership1794000000009
  implements MigrationInterface
{
  name = 'AddPatientNutritionistOwnership1794000000009';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE `patients`
      ADD COLUMN `nutritionist_id` INT UNSIGNED NULL AFTER `id`
    `);

    await queryRunner.query(`
      ALTER TABLE `patients`
      ADD INDEX `IDX_patients_nutritionist_status_created_at`
        (`nutritionist_id`, `status`, `created_at`)
    `);

    await queryRunner.query(`
      ALTER TABLE `patients`
      ADD CONSTRAINT `FK_patients_nutritionist`
      FOREIGN KEY (`nutritionist_id`) REFERENCES `users`(`id`)
      ON DELETE RESTRICT ON UPDATE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE `patients`
      ADD UNIQUE INDEX `UQ_patients_nutritionist_email`
        (`nutritionist_id`, `email`)
    `);

    await queryRunner.query(`
      ALTER TABLE `patients`
      ADD COLUMN `unassigned_email` VARCHAR(254)
        GENERATED ALWAYS AS (
          CASE WHEN `nutritionist_id` IS NULL THEN `email` ELSE NULL END
        ) VIRTUAL
    `);

    await queryRunner.query(`
      ALTER TABLE `patients`
      ADD UNIQUE INDEX `UQ_patients_unassigned_email` (`unassigned_email`)
    `);

    await queryRunner.query(`
      ALTER TABLE `patients`
      DROP INDEX `IDX_64e2031265399f5690b0beba6a`
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const duplicates: unknown = await queryRunner.query(`
      SELECT `email`, COUNT(*) AS `count`
      FROM `patients`
      GROUP BY `email`
      HAVING COUNT(*) > 1
      LIMIT 1
    `);

    if (Array.isArray(duplicates) && duplicates.length > 0) {
      throw new Error(
        'No se puede revertir la propiedad de pacientes: existen correos repetidos entre distintos nutriólogos. Deben resolverse antes de restaurar la unicidad global.',
      );
    }

    await queryRunner.query(`
      ALTER TABLE `patients`
      ADD UNIQUE INDEX `IDX_64e2031265399f5690b0beba6a` (`email`)
    `);

    await queryRunner.query(`
      ALTER TABLE `patients`
      DROP INDEX `UQ_patients_unassigned_email`
    `);

    await queryRunner.query(`
      ALTER TABLE `patients`
      DROP COLUMN `unassigned_email`
    `);

    await queryRunner.query(`
      ALTER TABLE `patients`
      DROP INDEX `UQ_patients_nutritionist_email`
    `);

    await queryRunner.query(`
      ALTER TABLE `patients`
      DROP FOREIGN KEY `FK_patients_nutritionist`
    `);

    await queryRunner.query(`
      ALTER TABLE `patients`
      DROP INDEX `IDX_patients_nutritionist_status_created_at`
    `);

    await queryRunner.query(`
      ALTER TABLE `patients`
      DROP COLUMN `nutritionist_id`
    `);
  }
}
