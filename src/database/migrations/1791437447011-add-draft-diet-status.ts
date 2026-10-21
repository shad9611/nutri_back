import { MigrationInterface, QueryRunner } from 'typeorm';

function isDraftCountRow(value: unknown): value is { count: number | string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'count' in value &&
    (typeof value.count === 'number' || typeof value.count === 'string')
  );
}

export class AddDraftDietStatus1791437447011 implements MigrationInterface {
  name = 'AddDraftDietStatus1791437447011';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE diets
      MODIFY status ENUM('draft', 'active', 'completed') NOT NULL DEFAULT 'draft'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const drafts: unknown = await queryRunner.query(
      `SELECT COUNT(*) AS count FROM diets WHERE status = 'draft'`,
    );
    if (
      !Array.isArray(drafts) ||
      drafts.length === 0 ||
      !isDraftCountRow(drafts[0])
    ) {
      throw new Error('Could not verify whether draft diets exist.');
    }
    if (Number(drafts[0].count) > 0) {
      throw new Error(
        'Cannot remove draft status while draft diets still exist.',
      );
    }
    await queryRunner.query(`
      ALTER TABLE diets
      MODIFY status ENUM('active', 'completed') NOT NULL DEFAULT 'active'
    `);
  }
}
