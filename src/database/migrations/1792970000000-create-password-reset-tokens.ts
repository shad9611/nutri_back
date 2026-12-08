import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreatePasswordResetTokens1792970000000 implements MigrationInterface {
  name = 'CreatePasswordResetTokens1792970000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE password_reset_tokens (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        user_id INT UNSIGNED NOT NULL,
        token_hash CHAR(64) NOT NULL,
        expires_at DATETIME(6) NOT NULL,
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        PRIMARY KEY (id),
        UNIQUE INDEX UQ_password_reset_tokens_token_hash (token_hash),
        INDEX IDX_password_reset_tokens_user_id (user_id),
        INDEX IDX_password_reset_tokens_expires_at (expires_at),
        CONSTRAINT FK_password_reset_tokens_user
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE password_reset_tokens');
  }
}
