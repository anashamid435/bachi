import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

/** Throwaway rows for the Day 2 checks. Dropped with `/dev/core-check`. */
@Entity('dev_core_check_items')
export class DevCoreCheckItem {
  @PrimaryGeneratedColumn('uuid', {
    primaryKeyConstraintName: 'pk_dev_core_check_items',
  })
  id: string;

  @Column({ type: 'varchar', length: 100 })
  label: string;

  /** Newest first: `(created_at DESC, id DESC)`, written in the migration. */
  @Index('idx_dev_core_check_items_created_at', { synchronize: false })
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
