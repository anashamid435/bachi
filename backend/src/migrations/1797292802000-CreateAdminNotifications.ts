import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Admin alerts and who has read them. `admin_notification_reads.admin_id`
 * gets its foreign key to `users` when admin accounts are migrated.
 */
export class CreateAdminNotifications1797292802000 implements MigrationInterface {
  name = 'CreateAdminNotifications1797292802000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "admin_notifications" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "kind" varchar(60) NOT NULL,
        "source_key" varchar(200) NOT NULL,
        "title" varchar(200) NOT NULL,
        "body" text NOT NULL,
        "href" varchar(500),
        "section" varchar(20) NOT NULL,
        "audience" varchar(20) NOT NULL,
        "urgent" boolean NOT NULL DEFAULT false,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_admin_notifications" PRIMARY KEY ("id"),
        CONSTRAINT "uq_admin_notifications_source_key" UNIQUE ("source_key"),
        CONSTRAINT "chk_admin_notifications_section" CHECK ("section" IN ('needs_action', 'updates')),
        CONSTRAINT "chk_admin_notifications_audience" CHECK ("audience" IN ('all', 'elevated'))
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_admin_notifications_created_at" ON "admin_notifications" ("created_at" DESC, "id" DESC)`,
    );
    await queryRunner.query(`
      CREATE TABLE "admin_notification_reads" (
        "notification_id" uuid NOT NULL,
        "admin_id" uuid NOT NULL,
        "read_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_admin_notification_reads" PRIMARY KEY ("notification_id", "admin_id"),
        CONSTRAINT "fk_admin_notification_reads_notification" FOREIGN KEY ("notification_id")
          REFERENCES "admin_notifications" ("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_admin_notification_reads_admin_id" ON "admin_notification_reads" ("admin_id")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "admin_notification_reads"`);
    await queryRunner.query(`DROP TABLE "admin_notifications"`);
  }
}
