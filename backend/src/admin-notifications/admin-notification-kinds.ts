/** Where an alert sits in the bell and on `/notifications`. */
export const ADMIN_NOTIFICATION_SECTIONS = ['needs_action', 'updates'] as const;
export type AdminNotificationSection =
  (typeof ADMIN_NOTIFICATION_SECTIONS)[number];

/** Who sees it: every admin, or elevated admins only. */
export const ADMIN_NOTIFICATION_AUDIENCES = ['all', 'elevated'] as const;
export type AdminNotificationAudience =
  (typeof ADMIN_NOTIFICATION_AUDIENCES)[number];

export interface AdminNotificationKindDefinition {
  section: AdminNotificationSection;
  audience: AdminNotificationAudience;
  /** Stands out in the bell; the most important also email the team (Day 16). */
  urgent: boolean;
}

/**
 * Every kind of admin alert. Each day that alerts admins adds its kinds here;
 * the row stores the kind's section, audience and urgent flag as they were.
 */
export const ADMIN_NOTIFICATION_KINDS = {
  /** Test tools only: `POST /dev/core-check/alert`. */
  dev_core_check: { section: 'updates', audience: 'all', urgent: false },
} as const satisfies Record<string, AdminNotificationKindDefinition>;

export type AdminNotificationKind = keyof typeof ADMIN_NOTIFICATION_KINDS;

export function isAdminNotificationKind(
  kind: unknown,
): kind is AdminNotificationKind {
  return (
    typeof kind === 'string' && Object.hasOwn(ADMIN_NOTIFICATION_KINDS, kind)
  );
}
