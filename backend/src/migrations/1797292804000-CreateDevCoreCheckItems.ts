import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Throwaway table behind `/dev/core-check/items` (Day 2 checks). A later
 * migration drops it with the dev routes.
 */
export class CreateDevCoreCheckItems1797292804000 implements MigrationInterface {
  name = 'CreateDevCoreCheckItems1797292804000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "dev_core_check_items" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "label" varchar(100) NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_dev_core_check_items" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_dev_core_check_items_created_at" ON "dev_core_check_items" ("created_at" DESC, "id" DESC)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "dev_core_check_items"`);
  }
}
