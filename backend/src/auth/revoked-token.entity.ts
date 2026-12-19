import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

/**
 * Запис чорного списку JWT: токен із цим jti відкликаний через logout
 * і не приймається до моменту natural-строку expiresAt.
 */
@Entity('revoked_tokens')
@Unique('UQ_revoked_tokens_jti', ['jti'])
@Index('IDX_revoked_tokens_expiresAt', ['expiresAt'])
export class RevokedToken {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** Унікальний ідентифікатор JWT (jti), який присвоюється під час кожного входу. */
  @Column({ length: 64 })
  jti: string;

  /** Момент, коли токен і так прострочиться — після нього запис не потрібен. */
  @Column({ type: 'timestamp' })
  expiresAt: Date;

  @CreateDateColumn()
  createdAt: Date;
}