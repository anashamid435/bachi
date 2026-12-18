import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Versioned platform settings. A trigger refuses UPDATE, DELETE and
 * TRUNCATE: a change is always a new version. Writes version 1, "Starting
 * values" (provider commission 8%, customer service fee 7%), the same values
 * as `DEFAULT_SETTINGS`. They are written out here on purpose: a migration
 * never changes, the code defaults may.
 */
export class CreatePlatformSettingsVersions1797292803000 implements MigrationInterface {
  name = 'CreatePlatformSettingsVersions1797292803000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "platform_settings_versions" (
        "version" integer NOT NULL,
        "setting_values" jsonb NOT NULL,
        "note" varchar(500) NOT NULL,
        "saved_by_id" uuid,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_platform_settings_versions" PRIMARY KEY ("version"),
        CONSTRAINT "chk_platform_settings_versions_version" CHECK ("version" >= 1),
        CONSTRAINT "chk_platform_settings_versions_values" CHECK (jsonb_typeof("setting_values") = 'object')
      )
    `);
    await queryRunner.query(`
      CREATE FUNCTION "platform_settings_versions_refuse_change"() RETURNS trigger
      LANGUAGE plpgsql AS $$
      BEGIN
        RAISE EXCEPTION 'platform_settings_versions rows are never changed or deleted; save a new version instead'
          USING ERRCODE = 'restrict_violation';
      END;
      $$
    `);
    await queryRunner.query(`
      CREATE TRIGGER "platform_settings_versions_no_update_delete"
      BEFORE UPDATE OR DELETE ON "platform_settings_versions"
      FOR EACH ROW EXECUTE FUNCTION "platform_settings_versions_refuse_change"()
    `);
    await queryRunner.query(`
      CREATE TRIGGER "platform_settings_versions_no_truncate"
      BEFORE TRUNCATE ON "platform_settings_versions"
      FOR EACH STATEMENT EXECUTE FUNCTION "platform_settings_versions_refuse_change"()
    `);
    await queryRunner.query(
      `INSERT INTO "platform_settings_versions" ("version", "setting_values", "note") VALUES (1, $1::jsonb, 'Starting values')`,
      [
        JSON.stringify({
          fees: { providerCommissionPercent: 8, customerServiceFeePercent: 7 },
        }),
      ],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "platform_settings_versions"`);
    await queryRunner.query(
      `DROP FUNCTION "platform_settings_versions_refuse_change"()`,
    );
  }
}
