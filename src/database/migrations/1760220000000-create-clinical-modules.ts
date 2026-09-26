import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateClinicalModules1760220000000 implements MigrationInterface {
  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE TABLE diets (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, patient_id INT UNSIGNED NULL,
      template_id INT UNSIGNED NULL, name VARCHAR(150) NOT NULL, start_date DATE NOT NULL,
      end_date DATE NULL, calories INT UNSIGNED NOT NULL, objective VARCHAR(500) NULL,
      notes TEXT NULL, status ENUM('active','completed') NOT NULL DEFAULT 'active',
      created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), deleted_at DATETIME(6) NULL,
      INDEX IDX_diets_patient_status (patient_id, status),
      CONSTRAINT FK_diets_patient FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
      CONSTRAINT FK_diets_template FOREIGN KEY (template_id) REFERENCES diets(id) ON DELETE SET NULL
    ) ENGINE=InnoDB`);
    await q.query(`CREATE TABLE diet_meals (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, diet_id INT UNSIGNED NOT NULL,
      meal_time VARCHAR(20) NOT NULL, name VARCHAR(150) NOT NULL, foods TEXT NOT NULL,
      calories INT UNSIGNED NOT NULL, notes TEXT NULL, display_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
      CONSTRAINT FK_diet_meals_diet FOREIGN KEY (diet_id) REFERENCES diets(id) ON DELETE CASCADE
    ) ENGINE=InnoDB`);
    await q.query(`CREATE TABLE meal_history (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, patient_id INT UNSIGNED NOT NULL,
      name VARCHAR(150) NOT NULL, meal_time VARCHAR(20) NOT NULL, foods TEXT NOT NULL,
      calories INT UNSIGNED NOT NULL, notes TEXT NULL, created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), deleted_at DATETIME(6) NULL,
      INDEX IDX_meal_history_patient (patient_id), CONSTRAINT FK_meal_history_patient FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
    ) ENGINE=InnoDB`);
    await q.query(`CREATE TABLE meal_history_changes (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, meal_history_id INT UNSIGNED NOT NULL,
      reason VARCHAR(500) NOT NULL, description TEXT NOT NULL, modified_by VARCHAR(150) NULL, created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
      CONSTRAINT FK_meal_history_changes_meal FOREIGN KEY (meal_history_id) REFERENCES meal_history(id) ON DELETE CASCADE
    ) ENGINE=InnoDB`);
    await q.query(`CREATE TABLE progress_records (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, patient_id INT UNSIGNED NOT NULL,
      record_date DATE NOT NULL, weight DECIMAL(5,2) NOT NULL, calories_consumed INT UNSIGNED NULL,
      calories_target INT UNSIGNED NULL, satisfaction_level TINYINT UNSIGNED NULL, notes TEXT NULL,
      created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), deleted_at DATETIME(6) NULL,
      INDEX IDX_progress_patient_date (patient_id, record_date), CONSTRAINT FK_progress_patient FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
    ) ENGINE=InnoDB`);
  }
  async down(q: QueryRunner): Promise<void> {
    for (const table of [
      'progress_records',
      'meal_history_changes',
      'meal_history',
      'diet_meals',
      'diets',
    ])
      await q.query(`DROP TABLE IF EXISTS ${table}`);
  }
}
