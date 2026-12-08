import { MigrationInterface, QueryRunner } from 'typeorm';

export class AlignPatientDietTrackingModel1794000000001 implements MigrationInterface {
  name = 'AlignPatientDietTrackingModel1794000000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const patientsTable = await queryRunner.getTable('patients');
    if (!patientsTable) {
      throw new Error('La tabla patients no existe.');
    }
    const userIdType = await this.getIntegerColumnType(
      queryRunner,
      'users',
      'id',
    );

    if (!(await queryRunner.hasColumn('patients', 'user_id'))) {
      await queryRunner.query(
        `ALTER TABLE patients ADD COLUMN user_id ${userIdType} NULL`,
      );
    }
    const hasUniqueUserId = patientsTable.indices.some(
      (index) => index.isUnique && index.columnNames.includes('user_id'),
    );
    if (!hasUniqueUserId) {
      await queryRunner.query(`
        ALTER TABLE patients
          ADD UNIQUE KEY uq_patients_user_id (user_id)
      `);
    }
    const hasUserForeignKey = patientsTable.foreignKeys.some(
      (foreignKey) =>
        foreignKey.columnNames.includes('user_id') &&
        foreignKey.referencedTableName === 'users',
    );
    if (!hasUserForeignKey) {
      await queryRunner.query(`
        ALTER TABLE patients
          ADD CONSTRAINT fk_patients_user
            FOREIGN KEY (user_id) REFERENCES users(id)
            ON DELETE SET NULL ON UPDATE CASCADE
      `);
    }

    const patientIdType = await this.getIntegerColumnType(
      queryRunner,
      'patients',
      'id',
    );
    // Keep assignment integrity checks in the service because this database
    // rejects the foreign keys while creating this table.
    await queryRunner.query(`
      CREATE TABLE patient_assignments (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        patient_id ${patientIdType} NOT NULL,
        nutritionist_id ${userIdType} NOT NULL,
        status ENUM('active', 'ended') NOT NULL DEFAULT 'active',
        active_patient_id ${patientIdType}
          GENERATED ALWAYS AS (
            CASE WHEN status = 'active' THEN patient_id ELSE NULL END
          ) STORED,
        assigned_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        ended_at DATETIME(6) NULL,
        PRIMARY KEY (id),
        UNIQUE KEY uq_patient_assignments_active_patient (active_patient_id),
        KEY idx_patient_assignments_nutritionist_status (nutritionist_id, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await queryRunner.query(`
      INSERT INTO patient_assignments (patient_id, nutritionist_id, assigned_at)
      SELECT patient_id, professional_user_id, created_at
      FROM patient_professional_access
      WHERE permission = 'owner'
    `);

    await queryRunner.query(`
      CREATE TABLE nutritionist_settings (
        nutritionist_id ${userIdType} NOT NULL,
        diet_edit_window_days INT UNSIGNED NOT NULL DEFAULT 7,
        updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
          ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (nutritionist_id),
        CONSTRAINT chk_nutritionist_edit_window
          CHECK (diet_edit_window_days BETWEEN 0 AND 365),
        CONSTRAINT fk_nutritionist_settings_user
          FOREIGN KEY (nutritionist_id) REFERENCES users(id)
          ON DELETE CASCADE ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await queryRunner.query(`
      INSERT INTO nutritionist_settings (nutritionist_id)
      SELECT id FROM users WHERE role = 'nutritionist'
    `);

    await queryRunner.query(`
      ALTER TABLE diets
        ADD COLUMN published_at DATETIME(6) NULL,
        ADD COLUMN editable_until DATETIME(6) NULL
    `);
    await queryRunner.query(`
      UPDATE diets
      SET published_at = created_at,
          editable_until = DATE_ADD(created_at, INTERVAL 7 DAY)
      WHERE status = 'active'
    `);
    await queryRunner.query(`
      CREATE TABLE diet_change_audits (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        diet_id INT UNSIGNED NOT NULL,
        changed_by_user_id ${userIdType} NOT NULL,
        change_type VARCHAR(50) NOT NULL,
        previous_values JSON NOT NULL,
        new_values JSON NOT NULL,
        changed_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        PRIMARY KEY (id),
        KEY idx_diet_change_audits_diet_changed (diet_id, changed_at),
        CONSTRAINT fk_diet_change_audits_diet
          FOREIGN KEY (diet_id) REFERENCES diets(id)
          ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_diet_change_audits_user
          FOREIGN KEY (changed_by_user_id) REFERENCES users(id)
          ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      ALTER TABLE meal_history
        ADD COLUMN consumed_at DATETIME(6) NULL,
        ADD COLUMN prescribed_diet_meal_id INT UNSIGNED NULL
    `);
    await queryRunner.query(`
      UPDATE meal_history SET consumed_at = created_at WHERE consumed_at IS NULL
    `);
    await queryRunner.query(`
      ALTER TABLE meal_history
        MODIFY COLUMN consumed_at DATETIME(6) NOT NULL,
        ADD KEY idx_meal_history_patient_consumed (patient_id, consumed_at),
        ADD KEY idx_meal_history_prescribed_meal (prescribed_diet_meal_id),
        ADD CONSTRAINT fk_meal_history_prescribed_meal
          FOREIGN KEY (prescribed_diet_meal_id) REFERENCES diet_meals(id)
          ON DELETE SET NULL ON UPDATE CASCADE
    `);
    await queryRunner.query(`
      CREATE TABLE meal_history_foods (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        meal_history_id INT UNSIGNED NOT NULL,
        catalog_food_id CHAR(36) NOT NULL,
        catalog_edition_id CHAR(36) NOT NULL,
        catalog_portion_id CHAR(36) NULL,
        food_name_snapshot VARCHAR(240) NOT NULL,
        portion_snapshot VARCHAR(240) NULL,
        quantity DECIMAL(12,3) NOT NULL,
        unit_snapshot VARCHAR(50) NOT NULL,
        energy_kcal DECIMAL(12,3) NULL,
        protein_g DECIMAL(12,3) NULL,
        carbohydrates_g DECIMAL(12,3) NULL,
        lipids_g DECIMAL(12,3) NULL,
        fiber_g DECIMAL(12,3) NULL,
        nutritional_snapshot JSON NOT NULL,
        PRIMARY KEY (id),
        KEY idx_meal_history_foods_history (meal_history_id),
        CONSTRAINT chk_meal_history_foods_quantity CHECK (quantity > 0),
        CONSTRAINT fk_meal_history_foods_history
          FOREIGN KEY (meal_history_id) REFERENCES meal_history(id)
          ON DELETE CASCADE ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE measurement_definitions (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        nutritionist_id ${userIdType} NULL,
        code VARCHAR(80) NOT NULL,
        name VARCHAR(150) NOT NULL,
        unit VARCHAR(30) NOT NULL,
        required_for_calculation TINYINT(1) NOT NULL DEFAULT 0,
        formula_key VARCHAR(100) NULL,
        status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
        PRIMARY KEY (id),
        UNIQUE KEY uq_measurement_definition_owner_code (nutritionist_id, code),
        CONSTRAINT fk_measurement_definitions_nutritionist
          FOREIGN KEY (nutritionist_id) REFERENCES users(id)
          ON DELETE CASCADE ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await queryRunner.query(`
      INSERT INTO measurement_definitions
        (nutritionist_id, code, name, unit, required_for_calculation, formula_key)
      VALUES (NULL, 'weight', 'Peso', 'kg', 1, 'energy_requirements')
    `);
    await queryRunner.query(`
      CREATE TABLE progress_measurements (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        progress_record_id INT UNSIGNED NOT NULL,
        measurement_definition_id INT UNSIGNED NOT NULL,
        value DECIMAL(12,3) NOT NULL,
        unit_snapshot VARCHAR(30) NOT NULL,
        PRIMARY KEY (id),
        UNIQUE KEY uq_progress_measurement_record_definition
          (progress_record_id, measurement_definition_id),
        CONSTRAINT chk_progress_measurements_value CHECK (value >= 0),
        CONSTRAINT fk_progress_measurements_record
          FOREIGN KEY (progress_record_id) REFERENCES progress_records(id)
          ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_progress_measurements_definition
          FOREIGN KEY (measurement_definition_id) REFERENCES measurement_definitions(id)
          ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await queryRunner.query(`
      INSERT INTO progress_measurements
        (progress_record_id, measurement_definition_id, value, unit_snapshot)
      SELECT progress.id, definition.id, progress.weight, definition.unit
      FROM progress_records progress
      CROSS JOIN measurement_definitions definition
      WHERE definition.code = 'weight' AND definition.nutritionist_id IS NULL
    `);
    await queryRunner.query(`
      ALTER TABLE progress_records
        MODIFY COLUMN weight DECIMAL(5,2) NULL
    `);

    await queryRunner.query(`
      ALTER TABLE diet_meal_items
        ADD COLUMN catalog_food_id CHAR(36) NULL,
        ADD COLUMN catalog_edition_id CHAR(36) NULL,
        ADD COLUMN catalog_portion_id CHAR(36) NULL,
        ADD COLUMN food_name_snapshot VARCHAR(240) NULL,
        ADD COLUMN portion_snapshot VARCHAR(240) NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE diet_meal_items
        DROP COLUMN portion_snapshot,
        DROP COLUMN food_name_snapshot,
        DROP COLUMN catalog_portion_id,
        DROP COLUMN catalog_edition_id,
        DROP COLUMN catalog_food_id
    `);
    await queryRunner.query(`
      ALTER TABLE progress_records MODIFY COLUMN weight DECIMAL(5,2) NOT NULL
    `);
    await queryRunner.query('DROP TABLE IF EXISTS progress_measurements');
    await queryRunner.query('DROP TABLE IF EXISTS measurement_definitions');
    await queryRunner.query('DROP TABLE IF EXISTS meal_history_foods');
    await queryRunner.query(`
      ALTER TABLE meal_history
        DROP FOREIGN KEY fk_meal_history_prescribed_meal,
        DROP INDEX idx_meal_history_prescribed_meal,
        DROP INDEX idx_meal_history_patient_consumed,
        DROP COLUMN prescribed_diet_meal_id,
        DROP COLUMN consumed_at
    `);
    await queryRunner.query('DROP TABLE IF EXISTS diet_change_audits');
    await queryRunner.query(`
      ALTER TABLE diets DROP COLUMN editable_until, DROP COLUMN published_at
    `);
    await queryRunner.query('DROP TABLE IF EXISTS nutritionist_settings');
    await queryRunner.query('DROP TABLE IF EXISTS patient_assignments');
  }

  private async getIntegerColumnType(
    queryRunner: QueryRunner,
    tableName: string,
    columnName: string,
  ): Promise<string> {
    const table = await queryRunner.getTable(tableName);
    const column = table?.findColumnByName(columnName);
    if (!column) {
      throw new Error(`No existe ${tableName}.${columnName}.`);
    }

    const type = column.type.toLowerCase();
    if (
      ![
        'tinyint',
        'smallint',
        'mediumint',
        'int',
        'integer',
        'bigint',
      ].includes(type)
    ) {
      throw new Error(
        `La columna ${tableName}.${columnName} debe ser entera para crear sus relaciones.`,
      );
    }

    return `${type}${column.unsigned ? ' UNSIGNED' : ''}`;
  }
}
