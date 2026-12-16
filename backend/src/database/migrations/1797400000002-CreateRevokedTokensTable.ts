import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateRevokedTokensTable1797400000002
  implements MigrationInterface
{
  name = 'CreateRevokedTokensTable1797400000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "revoked_tokens" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "jti" character varying(64) NOT NULL, "expiresAt" TIMESTAMP NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_revoked_tokens_jti" UNIQUE ("jti"), CONSTRAINT "PK_revoked_tokens_id" PRIMARY KEY ("id"))`,
    );
    // за цим полем працює і перевірка чорного списку, і очищення прострочених записів
    await queryRunner.query(
      `CREATE INDEX "IDX_revoked_tokens_expiresAt" ON "revoked_tokens" ("expiresAt")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "public"."IDX_revoked_tokens_expiresAt"`,
    );
    await queryRunner.query(`DROP TABLE "revoked_tokens"`);
  }
}