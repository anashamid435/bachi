import { Injectable, Logger } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import {
  ADMIN_NOTIFICATION_KINDS,
  isAdminNotificationKind,
} from '../admin-notification-kinds';
import { AdminNotification } from '../entities/admin-notification.entity';
import type { AdminNotificationInput } from '../interfaces/admin-notification-input.interface';

const LIMITS = { sourceKey: 200, title: 200, body: 2000, href: 500 } as const;

/** Stores admin alerts. The bell, `/notifications` and live delivery come on Day 16. */
@Injectable()
export class AdminNotificationsService {
  private readonly logger = new Logger('AdminNotifications');

  constructor(private readonly dataSource: DataSource) {}

  /**
   * Stores an alert. Pass the transaction's manager to write it with the
   * decision it reports: if the transaction rolls back, so does the alert.
   * A repeated `sourceKey` stores nothing. Resolves `true` when stored.
   * Throws on invalid input or a database failure.
   */
  async notify(
    input: AdminNotificationInput,
    manager?: EntityManager,
  ): Promise<boolean> {
    const result = await (manager ?? this.dataSource.manager)
      .createQueryBuilder()
      .insert()
      .into(AdminNotification)
      .values(rowOf(input))
      .orIgnore()
      .returning(['id'])
      .execute();
    return Array.isArray(result.raw) && result.raw.length > 0;
  }

  /**
   * For webhooks and jobs, outside any transaction: never throws, so the
   * alert never fails the work. A failure is logged.
   */
  async notifySafely(input: AdminNotificationInput): Promise<boolean> {
    try {
      return await this.notify(input);
    } catch (error) {
      this.logger.error(
        `Alert ${String(input?.kind)} (${String(input?.sourceKey)}) was not stored`,
        error instanceof Error ? error.stack : String(error),
      );
      return false;
    }
  }
}

function rowOf(input: AdminNotificationInput): Partial<AdminNotification> {
  if (!isAdminNotificationKind(input.kind)) {
    throw new Error(`Unknown admin notification kind "${String(input.kind)}"`);
  }
  const href = input.href ?? null;
  if (href !== null && !isPanelPath(href)) {
    throw new Error(
      'An alert href is an admin panel path starting with one "/"',
    );
  }
  const { section, audience, urgent } = ADMIN_NOTIFICATION_KINDS[input.kind];
  return {
    kind: input.kind,
    sourceKey: requiredText(input.sourceKey, 'sourceKey', LIMITS.sourceKey),
    title: requiredText(input.title, 'title', LIMITS.title),
    body: requiredText(input.body, 'body', LIMITS.body),
    href,
    section,
    audience,
    urgent,
  };
}

function requiredText(value: unknown, field: string, max: number): string {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text || text.length > max) {
    throw new Error(`An alert ${field} is 1 to ${max} characters`);
  }
  return text;
}

function isPanelPath(href: string): boolean {
  return (
    href.startsWith('/') && !href.startsWith('//') && href.length <= LIMITS.href
  );
}
