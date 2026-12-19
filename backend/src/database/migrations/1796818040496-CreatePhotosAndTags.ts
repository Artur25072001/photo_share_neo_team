import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreatePhotosAndTags1796818040496 implements MigrationInterface {
  name = 'CreatePhotosAndTags1796818040496';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "tags" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "name" character varying(50) NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_d90243459a697eadb8ad56e9092" UNIQUE ("name"), CONSTRAINT "PK_e7dc17249a1148a1970748eda99" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "photos" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "imageUrl" character varying(500) NOT NULL, "publicId" character varying(255) NOT NULL, "description" character varying(1000), "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "ownerId" uuid NOT NULL, CONSTRAINT "PK_5220c45b8e32d49d767b9b3d725" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "photo_tags" ("photoId" uuid NOT NULL, "tagId" uuid NOT NULL, CONSTRAINT "PK_eadf9d8c12c1a6f586a555b7812" PRIMARY KEY ("photoId", "tagId"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_9b421f180faea913059194e732" ON "photo_tags"  ("photoId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_03292e7c4df70d6ffabf8d5dab" ON "photo_tags"  ("tagId") `,
    );
    await queryRunner.query(
      `ALTER TABLE "photos" ADD CONSTRAINT "FK_556eedea27ffaf50a4ee0c0a058" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "photo_tags" ADD CONSTRAINT "FK_9b421f180faea913059194e732d" FOREIGN KEY ("photoId") REFERENCES "photos"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "photo_tags" ADD CONSTRAINT "FK_03292e7c4df70d6ffabf8d5dab7" FOREIGN KEY ("tagId") REFERENCES "tags"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "photo_tags" DROP CONSTRAINT "FK_03292e7c4df70d6ffabf8d5dab7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "photo_tags" DROP CONSTRAINT "FK_9b421f180faea913059194e732d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "photos" DROP CONSTRAINT "FK_556eedea27ffaf50a4ee0c0a058"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_03292e7c4df70d6ffabf8d5dab"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_9b421f180faea913059194e732"`,
    );
    await queryRunner.query(`DROP TABLE "photo_tags"`);
    await queryRunner.query(`DROP TABLE "photos"`);
    await queryRunner.query(`DROP TABLE "tags"`);
  }
}
