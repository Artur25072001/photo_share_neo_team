import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateTransformedLinksTable1797400000001
  implements MigrationInterface
{
  name = 'CreateTransformedLinksTable1797400000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "transformed_links" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "transformation" character varying(100) NOT NULL, "url" character varying(1000) NOT NULL, "qrCode" text NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "photoId" uuid NOT NULL, CONSTRAINT "PK_transformed_links_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "transformed_links" ADD CONSTRAINT "FK_transformed_links_photoId_photos" FOREIGN KEY ("photoId") REFERENCES "photos"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_transformed_links_photoId" ON "transformed_links" ("photoId")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "public"."IDX_transformed_links_photoId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transformed_links" DROP CONSTRAINT "FK_transformed_links_photoId_photos"`,
    );
    await queryRunner.query(`DROP TABLE "transformed_links"`);
  }
}