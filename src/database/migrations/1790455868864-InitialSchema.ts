import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1790455868864 implements MigrationInterface {
  name = 'InitialSchema1790455868864';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX \`UQ_64e2031265399f5690b0beba6a5\` ON \`patients\``,
    );
    await queryRunner.query(
      `DROP INDEX \`UQ_patients_legacy_id\` ON \`patients\``,
    );
    await queryRunner.query(
      `DROP INDEX \`UQ_97672ac88f789774dd47f7c8be3\` ON \`users\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`patients\` CHANGE \`legacy_id\` \`legacy_id\` char(36) NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE \`patients\` ADD UNIQUE INDEX \`IDX_ff4ef7921a423961dc09b93b21\` (\`legacy_id\`)`,
    );
    await queryRunner.query(
      `ALTER TABLE \`patients\` ADD UNIQUE INDEX \`IDX_64e2031265399f5690b0beba6a\` (\`email\`)`,
    );
    await queryRunner.query(
      `ALTER TABLE \`users\` ADD UNIQUE INDEX \`IDX_97672ac88f789774dd47f7c8be\` (\`email\`)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`users\` DROP INDEX \`IDX_97672ac88f789774dd47f7c8be\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`patients\` DROP INDEX \`IDX_64e2031265399f5690b0beba6a\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`patients\` DROP INDEX \`IDX_ff4ef7921a423961dc09b93b21\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`patients\` CHANGE \`legacy_id\` \`legacy_id\` char(36) NOT NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX \`UQ_97672ac88f789774dd47f7c8be3\` ON \`users\` (\`email\`)`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX \`UQ_patients_legacy_id\` ON \`patients\` (\`legacy_id\`)`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX \`UQ_64e2031265399f5690b0beba6a5\` ON \`patients\` (\`email\`)`,
    );
  }
}
