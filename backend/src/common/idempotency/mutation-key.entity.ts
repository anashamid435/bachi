import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

/** What a write answered, as JSON. */
export type MutationResult = object | string | number | boolean | null;

/**
 * One row per write made with an `Idempotency-Key`: a retry with the same
 * body gets `result` back instead of writing again. Stored in the same
 * transaction as the write, so a write that rolls back leaves no key.
 */
@Entity('mutation_keys')
@Unique('uq_mutation_keys_actor_operation_key', ['actorId', 'operation', 'key'])
export class MutationKey {
  @PrimaryGeneratedColumn('uuid', {
    primaryKeyConstraintName: 'pk_mutation_keys',
  })
  id: string;

  /** Who made the write. No foreign key: accounts arrive on Day 3. */
  @Column({ name: 'actor_id', type: 'uuid' })
  actorId: string;

  /** What was done, e.g. `booking.request`. */
  @Column({ type: 'varchar', length: 100 })
  operation: string;

  @Column({ type: 'varchar', length: 100 })
  key: string;

  /** SHA-256 of the request body with its keys sorted. */
  @Column({ name: 'payload_hash', type: 'char', length: 64 })
  payloadHash: string;

  /** The first answer, given back to every retry. */
  @Column({ type: 'jsonb', nullable: true })
  result: MutationResult;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
