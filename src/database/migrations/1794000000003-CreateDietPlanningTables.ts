import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateDietPlanningTables1794000000003 implements MigrationInterface {
  name = 'CreateDietPlanningTables1794000000003';

  public async up(queryRunner: QueryRunner): Promise<void> {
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
    ]) {
      await queryRunner.query(`DROP TABLE ${table}`);
    }
  }
}
