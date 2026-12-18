import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';
import type { PlatformSettingsValues } from './constants/platform-settings.constants';

/**
 * One saved version of the platform settings. Rows are never updated or
 * deleted: a database trigger refuses it. A change is a new version.
 */
@Entity('platform_settings_versions')
export class PlatformSettingsVersion {
  /** 1, 2, 3… */
  @PrimaryColumn({
    type: 'int',
    primaryKeyConstraintName: 'pk_platform_settings_versions',
  })
  version: number;

  /** Every group as saved (`setting_values`; `values` is an SQL keyword). */
  @Column({ name: 'setting_values', type: 'jsonb' })
  values: Partial<PlatformSettingsValues>;

  /** Why it changed. */
  @Column({ type: 'varchar', length: 500 })
  note: string;

  /** The admin who saved it; null for version 1. Foreign key with admin accounts (Day 4). */
  @Column({ name: 'saved_by_id', type: 'uuid', nullable: true })
  savedById: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
