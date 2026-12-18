import { MigrationInterface, QueryRunner } from 'typeorm';

/** Server-side analytics, one row per domain event id. */
export class CreateAnalyticsEvents1797292801000 implements MigrationInterface {
  name = 'CreateAnalyticsEvents1797292801000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "analytics_events" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "event_id" uuid NOT NULL,
        "name" varchar(100) NOT NULL,
        "version" integer NOT NULL,
        "actor_id" uuid,
        "payload" jsonb NOT NULL,
        "occurred_at" timestamptz NOT NULL,
        "recorded_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_analytics_events" PRIMARY KEY ("id"),
        CONSTRAINT "uq_analytics_events_event_id" UNIQUE ("event_id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_analytics_events_name_occurred_at" ON "analytics_events" ("name", "occurred_at")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "analytics_events"`);
  }
}
