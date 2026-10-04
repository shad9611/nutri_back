import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreatePatientNutritionConfig1760000000000 implements MigrationInterface {
  name = 'CreatePatientNutritionConfig1760000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE patient_nutrition_config (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        patient_id INT UNSIGNED NOT NULL,

        protein_percentage DECIMAL(5,2) NOT NULL DEFAULT 20.00,
        carbohydrate_percentage DECIMAL(5,2) NOT NULL DEFAULT 60.00,
        fat_percentage DECIMAL(5,2) NOT NULL DEFAULT 20.00,

        water_ml_per_kg DECIMAL(6,2) NOT NULL DEFAULT 35.00,
        fiber_g_per_1000_kcal DECIMAL(6,2) NOT NULL DEFAULT 14.00,

        energy_adjustment_type ENUM('fixed', 'percentage')
          NOT NULL DEFAULT 'fixed',

        energy_adjustment_value DECIMAL(7,2) NOT NULL DEFAULT 0.00,

        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
          ON UPDATE CURRENT_TIMESTAMP(6),

        PRIMARY KEY (id),

        UNIQUE KEY uq_patient_nutrition_config_patient_id (patient_id),

        CONSTRAINT fk_patient_nutrition_config_patient
          FOREIGN KEY (patient_id)
          REFERENCES patients (id)
          ON DELETE CASCADE
          ON UPDATE CASCADE
      )
      ENGINE=InnoDB
      DEFAULT CHARSET=utf8mb4
      COLLATE=utf8mb4_unicode_ci;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE IF EXISTS patient_nutrition_config;
    `);
  }
}
