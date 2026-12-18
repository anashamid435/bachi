import * as Joi from 'joi';
import {
  DOMAIN_EVENTS,
  DomainEventName,
  DomainEventPayloads,
  isDomainEventName,
} from './domain-event.registry';

/** How every event travels: on the queue and to each handler. */
export interface DomainEventEnvelope<
  N extends DomainEventName = DomainEventName,
> {
  /** Unique per event; handlers and `analytics_events` dedupe on it. */
  id: string;
  name: N;
  version: number;
  /** ISO 8601. */
  occurredAt: string;
  /** Who caused it, when someone did. */
  actorId: string | null;
  payload: DomainEventPayloads[N];
}

const ENVELOPE_SCHEMA = Joi.object({
  id: Joi.string().uuid().required(),
  name: Joi.string().required(),
  version: Joi.number().integer().min(1).required(),
  occurredAt: Joi.string().isoDate().required(),
  actorId: Joi.string().uuid().allow(null).required(),
  payload: Joi.object().required(),
});

export type ParsedEnvelope =
  | { envelope: DomainEventEnvelope; error?: undefined }
  | { envelope?: undefined; error: string };

/**
 * Checks a queued envelope: its shape, a known event at the version this
 * code handles, and a payload matching that event's schema.
 */
export function parseEnvelope(data: unknown): ParsedEnvelope {
  const shape = ENVELOPE_SCHEMA.validate(data, { convert: false });
  if (shape.error) return { error: shape.error.message };
  const value = shape.value as DomainEventEnvelope;
  if (!isDomainEventName(value.name)) {
    return { error: `unknown event "${String(value.name)}"` };
  }
  const definition = DOMAIN_EVENTS[value.name];
  if (value.version !== definition.version) {
    return {
      error: `${value.name} version ${value.version}; this code handles version ${definition.version}`,
    };
  }
  const payload = definition.schema.validate(value.payload, { convert: false });
  if (payload.error) return { error: payload.error.message };
  return { envelope: value };
}
