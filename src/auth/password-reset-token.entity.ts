import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity({ name: 'password_reset_tokens' })
@Index('IDX_password_reset_tokens_user_id', ['userId'])
@Index('IDX_password_reset_tokens_expires_at', ['expiresAt'])
export class PasswordResetToken {
  @PrimaryGeneratedColumn('increment', {
    type: 'int',
    unsigned: true,
  })
  id!: number;

  @Column({
    name: 'user_id',
    type: 'int',
    unsigned: true,
  })
  userId!: number;

  @Column({
    name: 'token_hash',
    type: 'char',
    length: 64,
    unique: true,
  })
  tokenHash!: string;

  @Column({
    name: 'expires_at',
    type: 'datetime',
    precision: 6,
  })
  expiresAt!: Date;

  @CreateDateColumn({
    name: 'created_at',
    type: 'datetime',
    precision: 6,
  })
  createdAt!: Date;
}
