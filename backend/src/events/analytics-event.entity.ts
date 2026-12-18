import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

/**
 * The server-side funnel and lifecycle history, one row per domain event
 * marked `analytics: true`. `event_id` is unique, so a redelivered job stores
 * nothing new.
 */
@Entity('analytics_events')
@Unique('uq_analytics_events_event_id', ['eventId'])
@Index('idx_analytics_events_name_occurred_at', ['name', 'occurredAt'])
export class AnalyticsEvent {
  @PrimaryGeneratedColumn('uuid', {
    primaryKeyConstraintName: 'pk_analytics_events',
  })
  id: string;

  @Column({ name: 'event_id', type: 'uuid' })
  eventId: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'int' })
  version: number;

  /** No foreign key: history outlives account changes. */
  @Column({ name: 'actor_id', type: 'uuid', nullable: true })
  actorId: string | null;

  /** Ids and enums only, no personal data. */
  @Column({ type: 'jsonb' })
  payload: Record<string, unknown>;

  @Column({ name: 'occurred_at', type: 'timestamptz' })
  occurredAt: Date;

  @CreateDateColumn({ name: 'recorded_at', type: 'timestamptz' })
  recordedAt: Date;
}
