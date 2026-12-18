import * as Joi from 'joi';

/**
 * Every domain event's payload, by name (`area.action`). Payloads carry ids
 * and enums only: no emails, names or free text. Declare each event here and
 * in `DOMAIN_EVENTS`.
 */
export interface DomainEventPayloads {
  /** Test tools only: `POST /dev/core-check/event`. */
  'dev.core_check': { checkId: string };
}

export type DomainEventName = keyof DomainEventPayloads;

export interface DomainEventDefinition<N extends DomainEventName> {
  /** Bump when the payload changes. */
  version: number;
  /** Stored in `analytics_events` by `AnalyticsRecorder`. */
  analytics: boolean;
  /** Refuses anything else, including extra fields. */
  schema: Joi.ObjectSchema<DomainEventPayloads[N]>;
}

export const DOMAIN_EVENTS: {
  readonly [N in DomainEventName]: DomainEventDefinition<N>;
} = {
  'dev.core_check': {
    version: 1,
    analytics: true,
    schema: Joi.object({ checkId: Joi.string().uuid().required() }),
  },
};

export function isDomainEventName(name: unknown): name is DomainEventName {
  return typeof name === 'string' && Object.hasOwn(DOMAIN_EVENTS, name);
}
