import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateRatingsTable1797400000000 implements MigrationInterface {
  name = 'CreateRatingsTable1797400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // агрегати рейтингу живуть на самій світлині — дешева статистика і сортування
    await queryRunner.query(
      `ALTER TABLE "photos" ADD COLUMN "ratingAvg" double precision NOT NULL DEFAULT 0`,
    );
    await queryRunner.query(
      `ALTER TABLE "photos" ADD COLUMN "ratingCount" integer NOT NULL DEFAULT 0`,
    );
    await queryRunner.query(
      `CREATE TABLE "ratings" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "value" smallint NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "photoId" uuid NOT NULL, "authorId" uuid NOT NULL, CONSTRAINT "UQ_ratings_photoId_authorId" UNIQUE ("photoId", "authorId"), CONSTRAINT "PK_ratings_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "ratings" ADD CONSTRAINT "FK_ratings_photoId_photos" FOREIGN KEY ("photoId") REFERENCES "photos"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "ratings" ADD CONSTRAINT "FK_ratings_authorId_users" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    // індекси для сортування стрічки: за датою та за рейтингом
    await queryRunner.query(
      `CREATE INDEX "IDX_photos_createdAt" ON "photos" ("createdAt")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_photos_ratingAvg" ON "photos" ("ratingAvg")`,
    );
    // триграмний індекс для пошуку за описом (ILIKE '%...%'):
    // якщо pg_trgm недоступний на хостингу — просто пропускаємо, пошук працює і так
    await queryRunner.query(
      `DO $$ BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_trgm;
  CREATE INDEX "IDX_photos_description_trgm" ON "photos" USING gin ("description" gin_trgm_ops);
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'pg_trgm недоступний, GIN-індекс пошуку пропускаємо: %', SQLERRM;
END $$`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."IDX_photos_description_trgm"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_photos_ratingAvg"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_photos_createdAt"`);
    await queryRunner.query(
      `ALTER TABLE "ratings" DROP CONSTRAINT "FK_ratings_authorId_users"`,
    );
    await queryRunner.query(
      `ALTER TABLE "ratings" DROP CONSTRAINT "FK_ratings_photoId_photos"`,
    );
    await queryRunner.query(`DROP TABLE "ratings"`);
    await queryRunner.query(`ALTER TABLE "photos" DROP COLUMN "ratingCount"`);
    await queryRunner.query(`ALTER TABLE "photos" DROP COLUMN "ratingAvg"`);
  }
}