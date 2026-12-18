import type { AdminNotificationKind } from '../admin-notification-kinds';

export interface AdminNotificationInput {
  kind: AdminNotificationKind;
  /**
   * Names what the alert is about, so a retried job or webhook stores it
   * once, e.g. `provider-application:<id>:submitted`. Up to 200 characters.
   */
  sourceKey: string;
  /** Up to 200 characters. */
  title: string;
  /** Up to 2000 characters. */
  body: string;
  /** Admin panel path the alert opens, e.g. `/providers/<id>`. */
  href?: string | null;
}
