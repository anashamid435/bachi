import {
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { AdminNotification } from './admin-notification.entity';

/**
 * That one admin has read one alert. `admin_id` gets its foreign key to
 * `users` when admin accounts are migrated (Day 3/4).
 */
@Entity('admin_notification_reads')
export class AdminNotificationRead {
  @PrimaryColumn({
    name: 'notification_id',
    type: 'uuid',
    primaryKeyConstraintName: 'pk_admin_notification_reads',
  })
  notificationId: string;

  @Index('idx_admin_notification_reads_admin_id')
  @PrimaryColumn({
    name: 'admin_id',
    type: 'uuid',
    primaryKeyConstraintName: 'pk_admin_notification_reads',
  })
  adminId: string;

  @ManyToOne(() => AdminNotification, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'notification_id',
    foreignKeyConstraintName: 'fk_admin_notification_reads_notification',
  })
  notification?: AdminNotification;

  @CreateDateColumn({ name: 'read_at', type: 'timestamptz' })
  readAt: Date;
}
