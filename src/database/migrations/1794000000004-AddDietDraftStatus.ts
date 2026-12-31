import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDietDraftStatus1794000000004 implements MigrationInterface {
  name = 'AddDietDraftStatus1794000000004';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      "ALTER TABLE diets MODIFY status ENUM('draft', 'active', 'completed') NOT NULL DEFAULT 'active'",
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const rows: unknown = await queryRunner.query(
      "SELECT COUNT(*) AS count FROM diets WHERE status = 'draft'",
    );
    if (
      !Array.isArray(rows) ||
      rows.length !== 1 ||
      typeof rows[0]?.count === 'undefined' ||
      Number(rows[0].count) !== 0
    ) {
      throw new Error(
        'No se puede retirar el estado draft mientras existan borradores o no se pueda verificar su número.',
      );
    }
    await queryRunner.query(
      "ALTER TABLE diets MODIFY status ENUM('active', 'completed') NOT NULL DEFAULT 'active'",
    );
  }
}
