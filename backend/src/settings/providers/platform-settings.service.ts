import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import {
  CODE_DEFAULTS_NOTE,
  DEFAULT_SETTINGS,
  PlatformSettingsValues,
} from '../constants/platform-settings.constants';
import { PlatformSettingsVersion } from '../platform-settings-version.entity';

export interface PlatformSettingsSnapshot {
  /** 0 when nothing is stored and the code defaults apply. */
  version: number;
  values: PlatformSettingsValues;
  note: string;
  savedById: string | null;
  createdAt: Date | null;
}

/** The one way to read platform settings. Saving a version comes on Day 4. */
@Injectable()
export class PlatformSettingsService {
  constructor(
    @InjectRepository(PlatformSettingsVersion)
    private readonly versions: Repository<PlatformSettingsVersion>,
  ) {}

  /** The version in force. Pass a manager to read inside a transaction. */
  async currentVersion(
    manager?: EntityManager,
  ): Promise<PlatformSettingsSnapshot> {
    const repository = manager
      ? manager.getRepository(PlatformSettingsVersion)
      : this.versions;
    const [latest] = await repository.find({
      order: { version: 'DESC' },
      take: 1,
    });
    if (!latest) {
      return {
        version: 0,
        values: withDefaults({}),
        note: CODE_DEFAULTS_NOTE,
        savedById: null,
        createdAt: null,
      };
    }
    return {
      version: latest.version,
      values: withDefaults(latest.values),
      note: latest.note,
      savedById: latest.savedById,
      createdAt: latest.createdAt,
    };
  }

  /** The values in force. */
  async current(manager?: EntityManager): Promise<PlatformSettingsValues> {
    return (await this.currentVersion(manager)).values;
  }
}

/** Stored values over the code defaults, group by group. */
export function withDefaults(
  stored: Partial<PlatformSettingsValues> | null | undefined,
): PlatformSettingsValues {
  const merged: Record<string, unknown> = {};
  for (const [group, defaults] of Object.entries(DEFAULT_SETTINGS)) {
    const saved = (stored as Record<string, object> | null | undefined)?.[
      group
    ];
    merged[group] = { ...defaults, ...(saved ?? {}) };
  }
  return merged as unknown as PlatformSettingsValues;
}
