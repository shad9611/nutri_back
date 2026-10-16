import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreatePatientProfessionalAccess1791437447010 implements MigrationInterface {
  name = 'CreatePatientProfessionalAccess1791437447010';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE patient_professional_access (
        patient_id INT UNSIGNED NOT NULL,
        professional_user_id INT UNSIGNED NOT NULL,
        permission ENUM('owner', 'editor', 'reader') NOT NULL,
        owner_patient_id INT UNSIGNED GENERATED ALWAYS AS (
          CASE WHEN permission = 'owner' THEN patient_id ELSE NULL END
        ) STORED,
        granted_by_user_id INT UNSIGNED NULL,
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (patient_id, professional_user_id),
        UNIQUE KEY uq_patient_professional_access_owner (owner_patient_id),
        KEY idx_patient_professional_access_user (professional_user_id, permission),
        CONSTRAINT fk_patient_professional_access_patient FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
        CONSTRAINT fk_patient_professional_access_user FOREIGN KEY (professional_user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_patient_professional_access_granted_by FOREIGN KEY (granted_by_user_id) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS patient_professional_access');
  }
}
