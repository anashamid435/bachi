import { MigrationInterface, QueryRunner } from 'typeorm';

/** Idempotency-Key records for retry-safe writes (`MutationIdempotencyService`). */
export class CreateMutationKeys1797292800000 implements MigrationInterface {
  name = 'CreateMutationKeys1797292800000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "mutation_keys" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "actor_id" uuid NOT NULL,
        "operation" varchar(100) NOT NULL,
        "key" varchar(100) NOT NULL,
        "payload_hash" char(64) NOT NULL,
        "result" jsonb,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_mutation_keys" PRIMARY KEY ("id"),
        CONSTRAINT "uq_mutation_keys_actor_operation_key" UNIQUE ("actor_id", "operation", "key")
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "mutation_keys"`);
  }
}
