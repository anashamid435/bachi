import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import type {
  AdminNotificationAudience,
  AdminNotificationKind,
  AdminNotificationSection,
} from '../admin-notification-kinds';

/** One alert for the admin team. Never edited; read state is per admin. */
@Entity('admin_notifications')
@Unique('uq_admin_notifications_source_key', ['sourceKey'])
export class AdminNotification {
  @PrimaryGeneratedColumn('uuid', {
    primaryKeyConstraintName: 'pk_admin_notifications',
  })
  id: string;

  @Column({ type: 'varchar', length: 60 })
  kind: AdminNotificationKind;

  /** What the alert is about; a repeated key stores nothing. */
  @Column({ name: 'source_key', type: 'varchar', length: 200 })
  sourceKey: string;

  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ type: 'text' })
  body: string;

  /** Admin panel path the alert opens. */
  @Column({ type: 'varchar', length: 500, nullable: true })
  href: string | null;

  @Column({ type: 'varchar', length: 20 })
  section: AdminNotificationSection;

  @Column({ type: 'varchar', length: 20 })
  audience: AdminNotificationAudience;

  @Column({ type: 'boolean', default: false })
  urgent: boolean;

  /** Newest first: `(created_at DESC, id DESC)`, written in the migration. */
  @Index('idx_admin_notifications_created_at', { synchronize: false })
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
