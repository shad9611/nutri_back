import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSmaeCatalogLinks1794000000007 implements MigrationInterface {
  name = 'AddSmaeCatalogLinks1794000000007';

  async up(runner: QueryRunner): Promise<void> {
    await runner.query(`CREATE TABLE smae_group_links (
      edition_id VARCHAR(100) NOT NULL,
      external_group_id VARCHAR(100) NOT NULL,
      food_group_id INT UNSIGNED NOT NULL,
      PRIMARY KEY (edition_id, external_group_id),
      CONSTRAINT fk_smae_group_local FOREIGN KEY (food_group_id) REFERENCES food_groups(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
    await runner.query(`CREATE TABLE smae_food_links (
      edition_id VARCHAR(100) NOT NULL,
      external_food_id VARCHAR(100) NOT NULL,
      external_portion_id VARCHAR(100) NOT NULL,
      external_group_id VARCHAR(100) NULL,
      external_subgroup_id VARCHAR(100) NULL,
      food_id INT UNSIGNED NOT NULL,
      food_variant_id INT UNSIGNED NOT NULL,
      PRIMARY KEY (edition_id, external_food_id),
      CONSTRAINT fk_smae_food_local FOREIGN KEY (food_id) REFERENCES foods(id),
      CONSTRAINT fk_smae_variant_local FOREIGN KEY (food_variant_id) REFERENCES food_variants(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
  }

  async down(runner: QueryRunner): Promise<void> {
    await runner.query('DROP TABLE smae_food_links');
    await runner.query('DROP TABLE smae_group_links');
  }
}
