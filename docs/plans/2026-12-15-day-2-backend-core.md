# Day 2: backend core, admin alerts, settings

Date: Tuesday 15 December 2026. Source: `docs/build-guide-45-days/week-1.md` (Day 2), `backend/CLAUDE.md`. The spec the guide names for admin alerts (`2026-10-28-admin-notifications`) does not exist; the guide's Day 2 text is the spec. Backend only: no website or admin screens today.

## Decisions

- **Throttle tiers follow the guide** (`user-medium` 300 / 60 s, `user-long` 6000 / 1 h, blocked 5 minutes), not the older 120 / 2000 in `backend/CLAUDE.md`, which is updated to match.
- **No foreign keys to `users` yet.** Accounts arrive on Day 3 with UUID ids (the scaffold's integer-id entities are replaced then). `admin_notification_reads.admin_id`, `platform_settings_versions.saved_by_id` and `mutation_keys.actor_id` are UUID columns now; Day 3's or Day 4's migration adds the foreign keys.
- **Hand-written migrations** for today's tables. `migration:generate` would also pick up the scaffold's unmigrated account entities, and the settings trigger and version 1 cannot be generated.
- **Admin alerts store the kind's section, audience and urgent flag** on the row (copied from the kinds catalogue), so Day 16's bell filters in SQL.
- **Settings are one row per version** holding every group as JSON (`values.fees` today). The code defaults fill any group a stored version lacks; version 0 means nothing is stored.
- **No automated tests** (root `CLAUDE.md`). Each "Done when" line is run by hand with `curl` and `psql` against the dev core-check routes.

## Tasks

1. Migrations: `buildDataSourceOptions()` in `config/typeorm.config.ts`, `database/data-source.ts` for the CLI, scripts `migration:create|generate|run|revert|show` (development) and `migration:run:prod` (compiled, for staging), `uuidExtension: 'pgcrypto'`.
2. Config: one `registerAs` per area (`app`, `database`, `jwt`, `mail`, `redis`, `queue`, `throttle`), Joi for every new variable (`APP_ROLE`, `QUEUE_PREFIX`, `TRUST_PROXY_HOPS`, `TEST_TOOLS_ENABLED`, `THROTTLE_*`), `.env.example`; `config/load-env.ts` loads the env file before any module reads `process.env`.
3. `common/`: global error filter (one answer shape, unknown errors logged and answered 500 without details), `OneMessageValidationPipe` in `main.ts`, `@ReqContext()`, `@ActiveSessionId()`, `forEachDue`, `testToolsOn()`, pagination cleanup (limit 1–100).
4. `common/idempotency`: `MutationIdempotencyService.execute(manager, actorId, operation, key, payload, work)`, `@IdempotencyKey()` header check, table `mutation_keys`.
5. `queue/` and `worker.ts`: `APP_ROLE` `all | api | worker`; job processors load only when the role runs jobs.
6. `events/`: registry, `DomainEventsService.publish` (after commit, never throws, in-process fallback after 2 s), dispatcher with once-per-handler claims in Redis, `AnalyticsRecorder`, table `analytics_events`.
7. `throttle/`: Redis store with Lua scripts and a 300 ms fail-open, `IpThrottlerGuard` (before authentication) and `UserThrottlerGuard` (after), `@SkipAllThrottles()`, `THROTTLE_ENABLED`.
8. `admin-notifications/`: tables `admin_notifications` (unique `source_key`) and `admin_notification_reads`, kinds catalogue, `notify(input, manager?)`, `notifySafely(input)`.
9. `settings/`: table `platform_settings_versions` with a trigger refusing update, delete and truncate, version 1 "Starting values" (8% / 7%), `DEFAULT_SETTINGS`, `PlatformSettingsService.current()` / `currentVersion()`, `BOOKING_RESPONSE_HOURS`.
10. `dev/core-check` (only when `testToolsOn()`): items table paged, idempotent write, alert with rollback, test event delivered once or twice.
11. Docs: `docs/erd.md`, `backend/CLAUDE.md`, `docs/testing/not-tested.md`.

## Hand checks (Done when)

- Migrations run, revert one by one and run again cleanly.
- `POST /dev/core-check/event?deliveries=2` leaves exactly one `analytics_events` row for its event id.
- `GET /dev/core-check/items` returns `{ data, meta }` 10 at a time, sorted and counted in SQL.
- The same `Idempotency-Key` twice changes data once; the same key with another body answers 409.
- An alert in a rolled-back transaction leaves no row; the same `sourceKey` twice stores one.
- `PlatformSettingsService` reads version 1, "Starting values", 8% and 7%.

## As built (15 December)

- `mutation_keys` follows the ERD: a uuid `id`, with (`actor_id`, `operation`, `key`) unique.
- The settings column is `setting_values` (`values` is an SQL keyword); the entity property is still `values`.
- The throttle store also pauses for 5 seconds after a Redis failure, so an outage does not add 300 ms per tier to every request (found while checking the fail-open).
- The guards inject `ThrottleStore` explicitly: the library guard's own parameter decorator otherwise asks for its in-memory store.
- Requests Express cannot read (bad JSON, bad address, too large) get plain sentences; Nest hands them to the filter wrapped, with the parser's error as `cause`.
- Extra dev routes for the hand checks: `GET /dev/core-check/event/:eventId` (analytics rows for an event) and `GET /dev/core-check/settings`.
- The scaffold's `ExampleProcessor` and its test file were deleted; `tsconfig.seed.json` was fixed (`resolvePackageJsonExports` broke ts-node, so `seed:admin` could not run either).
