import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateDietNutritionFlow1791437447009 implements MigrationInterface {
  name = 'CreateDietNutritionFlow1791437447009';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE nutrition_sources (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        code VARCHAR(100) NOT NULL,
        name VARCHAR(200) NOT NULL,
        version VARCHAR(100) NOT NULL,
        country VARCHAR(100) NULL,
        published_at DATE NULL,
        reference_url VARCHAR(2048) NULL,
        notes TEXT NULL,
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        PRIMARY KEY (id),
        UNIQUE KEY uq_nutrition_sources_code (code)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await queryRunner.query(`
      CREATE TABLE food_groups (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        code VARCHAR(100) NOT NULL,
        name VARCHAR(150) NOT NULL,
        parent_id INT UNSIGNED NULL,
        description TEXT NULL,
        sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (id),
        UNIQUE KEY uq_food_groups_code (code),
        KEY idx_food_groups_parent (parent_id),
        CONSTRAINT fk_food_groups_parent FOREIGN KEY (parent_id) REFERENCES food_groups(id) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await queryRunner.query(`
      CREATE TABLE foods (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        code VARCHAR(100) NOT NULL,
        name VARCHAR(200) NOT NULL,
        description TEXT NULL,
        default_unit VARCHAR(20) NOT NULL DEFAULT 'g',
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (id),
        UNIQUE KEY uq_foods_code (code),
        KEY idx_foods_name (name)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await queryRunner.query(`
      CREATE TABLE food_variants (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        food_id INT UNSIGNED NOT NULL,
        code VARCHAR(100) NOT NULL,
        name VARCHAR(200) NOT NULL,
        preparation VARCHAR(200) NULL,
        edible_state VARCHAR(100) NULL,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (id),
        UNIQUE KEY uq_food_variants_code (code),
        KEY idx_food_variants_food (food_id),
        CONSTRAINT fk_food_variants_food FOREIGN KEY (food_id) REFERENCES foods(id) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await queryRunner.query(`
      CREATE TABLE food_group_assignments (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        food_id INT UNSIGNED NOT NULL,
        food_group_id INT UNSIGNED NOT NULL,
        assignment_type VARCHAR(50) NOT NULL,
        source_id INT UNSIGNED NULL,
        PRIMARY KEY (id),
        UNIQUE KEY uq_food_group_assignments (food_id, food_group_id, assignment_type),
        KEY idx_food_group_assignments_group (food_group_id),
        CONSTRAINT fk_food_group_assignments_food FOREIGN KEY (food_id) REFERENCES foods(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_food_group_assignments_group FOREIGN KEY (food_group_id) REFERENCES food_groups(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_food_group_assignments_source FOREIGN KEY (source_id) REFERENCES nutrition_sources(id) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await queryRunner.query(`
      CREATE TABLE nutrients (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        code VARCHAR(100) NOT NULL,
        name VARCHAR(150) NOT NULL,
        unit VARCHAR(30) NOT NULL,
        nutrient_type VARCHAR(50) NOT NULL,
        PRIMARY KEY (id),
        UNIQUE KEY uq_nutrients_code (code)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await queryRunner.query(`
      CREATE TABLE food_nutrient_values (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        food_variant_id INT UNSIGNED NOT NULL,
        nutrient_id INT UNSIGNED NOT NULL,
        amount DECIMAL(14,6) NOT NULL,
        basis_quantity DECIMAL(12,6) NOT NULL,
        basis_unit VARCHAR(20) NOT NULL,
        source_id INT UNSIGNED NOT NULL,
        PRIMARY KEY (id),
        UNIQUE KEY uq_food_nutrient_source (food_variant_id, nutrient_id, source_id),
        CONSTRAINT chk_food_nutrient_amount CHECK (amount >= 0),
        CONSTRAINT chk_food_nutrient_basis CHECK (basis_quantity > 0),
        CONSTRAINT fk_food_nutrient_variant FOREIGN KEY (food_variant_id) REFERENCES food_variants(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_food_nutrient_nutrient FOREIGN KEY (nutrient_id) REFERENCES nutrients(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_food_nutrient_source FOREIGN KEY (source_id) REFERENCES nutrition_sources(id) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await queryRunner.query(`
      CREATE TABLE food_portions (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        food_variant_id INT UNSIGNED NOT NULL,
        code VARCHAR(100) NOT NULL,
        name VARCHAR(150) NOT NULL,
        quantity DECIMAL(12,3) NOT NULL,
        unit VARCHAR(30) NOT NULL,
        grams_equivalent DECIMAL(12,3) NOT NULL,
        is_default TINYINT(1) NOT NULL DEFAULT 0,
        PRIMARY KEY (id),
        UNIQUE KEY uq_food_portions_variant_code (food_variant_id, code),
        CONSTRAINT chk_food_portions_grams CHECK (grams_equivalent > 0),
        CONSTRAINT fk_food_portions_variant FOREIGN KEY (food_variant_id) REFERENCES food_variants(id) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await queryRunner.query(`
      CREATE TABLE exchange_systems (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        code VARCHAR(100) NOT NULL,
        name VARCHAR(150) NOT NULL,
        version VARCHAR(100) NOT NULL,
        source_id INT UNSIGNED NOT NULL,
        status ENUM('draft', 'published', 'retired') NOT NULL DEFAULT 'draft',
        effective_from DATE NULL,
        effective_to DATE NULL,
        PRIMARY KEY (id),
        UNIQUE KEY uq_exchange_systems_code_version (code, version),
        CONSTRAINT fk_exchange_systems_source FOREIGN KEY (source_id) REFERENCES nutrition_sources(id) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await queryRunner.query(`
      CREATE TABLE food_exchanges (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        exchange_system_id INT UNSIGNED NOT NULL,
        food_group_id INT UNSIGNED NOT NULL,
        code VARCHAR(100) NOT NULL,
        name VARCHAR(150) NOT NULL,
        description TEXT NULL,
        reference_quantity_g DECIMAL(12,3) NOT NULL,
        PRIMARY KEY (id),
        UNIQUE KEY uq_food_exchanges_system_code (exchange_system_id, code),
        CONSTRAINT chk_food_exchanges_quantity CHECK (reference_quantity_g > 0),
        CONSTRAINT fk_food_exchanges_system FOREIGN KEY (exchange_system_id) REFERENCES exchange_systems(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_food_exchanges_group FOREIGN KEY (food_group_id) REFERENCES food_groups(id) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await queryRunner.query(`
      CREATE TABLE food_exchange_items (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        food_exchange_id INT UNSIGNED NOT NULL,
        food_variant_id INT UNSIGNED NOT NULL,
        quantity_g DECIMAL(12,3) NOT NULL,
        food_portion_id INT UNSIGNED NULL,
        notes TEXT NULL,
        PRIMARY KEY (id),
        UNIQUE KEY uq_food_exchange_items_exchange_variant (food_exchange_id, food_variant_id),
        CONSTRAINT chk_food_exchange_items_quantity CHECK (quantity_g > 0),
        CONSTRAINT fk_food_exchange_items_exchange FOREIGN KEY (food_exchange_id) REFERENCES food_exchanges(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_food_exchange_items_variant FOREIGN KEY (food_variant_id) REFERENCES food_variants(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_food_exchange_items_portion FOREIGN KEY (food_portion_id) REFERENCES food_portions(id) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await queryRunner.query(`
      CREATE TABLE diet_meal_items (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        diet_meal_id INT UNSIGNED NOT NULL,
        food_variant_id INT UNSIGNED NOT NULL,
        food_portion_id INT UNSIGNED NULL,
        quantity DECIMAL(12,3) NOT NULL,
        unit VARCHAR(30) NOT NULL,
        quantity_grams DECIMAL(12,3) NOT NULL,
        exchange_item_id INT UNSIGNED NULL,
        notes TEXT NULL,
        sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (id),
        KEY idx_diet_meal_items_meal (diet_meal_id, sort_order),
        KEY idx_diet_meal_items_variant (food_variant_id),
        CONSTRAINT chk_diet_meal_items_quantity CHECK (quantity > 0 AND quantity_grams > 0),
        CONSTRAINT fk_diet_meal_items_meal FOREIGN KEY (diet_meal_id) REFERENCES diet_meals(id) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_diet_meal_items_variant FOREIGN KEY (food_variant_id) REFERENCES food_variants(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_diet_meal_items_portion FOREIGN KEY (food_portion_id) REFERENCES food_portions(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_diet_meal_items_exchange_item FOREIGN KEY (exchange_item_id) REFERENCES food_exchange_items(id) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await queryRunner.query(`
      CREATE TABLE diet_nutrition_targets (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        diet_id INT UNSIGNED NOT NULL,
        requirement_calculation_id INT UNSIGNED NULL,
        energy_kcal DECIMAL(12,2) NOT NULL,
        protein_percentage DECIMAL(5,2) NOT NULL,
        carbohydrate_percentage DECIMAL(5,2) NOT NULL,
        fat_percentage DECIMAL(5,2) NOT NULL,
        protein_grams_target DECIMAL(12,3) NOT NULL,
        carbohydrate_grams_target DECIMAL(12,3) NOT NULL,
        fat_grams_target DECIMAL(12,3) NOT NULL,
        calculation_method VARCHAR(100) NOT NULL,
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        PRIMARY KEY (id),
        UNIQUE KEY uq_diet_nutrition_targets_diet (diet_id),
        CONSTRAINT chk_diet_nutrition_targets_energy CHECK (energy_kcal >= 0),
        CONSTRAINT chk_diet_nutrition_targets_grams CHECK (protein_grams_target >= 0 AND carbohydrate_grams_target >= 0 AND fat_grams_target >= 0),
        CONSTRAINT fk_diet_nutrition_targets_diet FOREIGN KEY (diet_id) REFERENCES diets(id) ON DELETE CASCADE ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await queryRunner.query(`
      CREATE TABLE diet_item_nutrient_snapshots (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        diet_meal_item_id INT UNSIGNED NOT NULL,
        nutrient_id INT UNSIGNED NOT NULL,
        amount DECIMAL(14,6) NOT NULL,
        source_id INT UNSIGNED NOT NULL,
        PRIMARY KEY (id),
        UNIQUE KEY uq_diet_item_nutrient (diet_meal_item_id, nutrient_id),
        CONSTRAINT chk_diet_item_nutrient_amount CHECK (amount >= 0),
        CONSTRAINT fk_diet_item_nutrient_item FOREIGN KEY (diet_meal_item_id) REFERENCES diet_meal_items(id) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_diet_item_nutrient_nutrient FOREIGN KEY (nutrient_id) REFERENCES nutrients(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_diet_item_nutrient_source FOREIGN KEY (source_id) REFERENCES nutrition_sources(id) ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const table of [
      'diet_item_nutrient_snapshots',
      'diet_nutrition_targets',
      'diet_meal_items',
      'food_exchange_items',
      'food_exchanges',
      'exchange_systems',
      'food_portions',
      'food_nutrient_values',
      'nutrients',
      'food_group_assignments',
      'food_variants',
      'foods',
      'food_groups',
      'nutrition_sources',
    ]) {
      await queryRunner.query(`DROP TABLE IF EXISTS ${table}`);
    }
  }
}
