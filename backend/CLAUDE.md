# NestJS Auth Template

NestJS 11 authentication template with PostgreSQL, TypeORM, JWT auth, admin management, and transactional email.

## Tech Stack

- **Runtime**: NestJS 11 (Express), TypeScript (ES2023, `nodenext` modules)
- **Database**: PostgreSQL via TypeORM (auto-loaded entities, `synchronize` off, CLI migrations via `src/database/data-source.ts`)
- **Auth**: JWT access/refresh tokens, bcryptjs, global `AuthenticationGuard`, `@Auth()` decorator for opt-out
- **Validation**: `class-validator` + `class-transformer` (global `ValidationPipe`), Joi for env validation
- **Mail**: `@nestjs-modules/mailer` with EJS templates
- **Docs**: Swagger at `/api`
- **Testing**: Jest 30, ts-jest, `@nestjs/testing`, supertest
- **Path aliases**: `@/*` maps to `src/*`

## Architecture

```
src/
├── config/          # registerAs config factories + Joi env validation; load-env.ts
├── common/          # Decorators, filters, pipes, helpers, idempotency, interceptors, middleware, pagination
├── database/
│   ├── data-source.ts  # The migration CLI's data source
│   └── seeds/       # Standalone ts-node seeders (run outside NestJS bootstrap)
├── migrations/      # Hand-written or generated TypeORM migrations
├── auths/           # Auth module (login, refresh, password reset, guards)
├── users/           # User module (signup, profile update)
├── admin/           # Admin module (admin login, user management)
├── mails/           # Mail module (SMTP + EJS templates)
├── files/           # Private uploads (S3) and signed-link access
├── events/          # Typed domain events, queue worker, analytics_events
├── redis/           # Shared ioredis client, CacheService
├── queue/           # BullMQ queues, QueueService
├── throttle/        # Redis throttle store, per-IP and per-account guards
├── admin-notifications/  # Admin alerts (stored; the bell comes on Day 16)
├── settings/        # Versioned platform settings (PlatformSettingsService)
├── dev/             # Test-tool routes, registered only when testToolsOn()
├── app.module.ts    # Root module: ConfigModule, TypeOrmModule, JWT, guards
├── main.ts          # HTTP entry: CORS, OneMessageValidationPipe, AllExceptionsFilter, Swagger
└── worker.ts        # Jobs-only entry (APP_ROLE=worker)
```

## Conventions

### Module structure

Each feature module follows this layout:

```
feature/
├── feature.module.ts
├── feature.controller.ts
├── feature.controller.spec.ts
├── providers/
│   ├── feature.service/            # Folder when spec exists
│   │   ├── feature.service.ts
│   │   └── feature.service.spec.ts
│   ├── action-name.provider/       # One provider per action (e.g. login.provider/)
│   │   ├── action-name.provider.ts
│   │   └── action-name.provider.spec.ts
│   └── standalone.provider.ts      # Plain file when no spec
├── dtos/
├── entities/
├── enums/
├── guards/          # (if needed)
├── decorators/      # (if needed)
└── interfaces/      # (if needed)
```

### Config pattern

All configs use `registerAs` from `@nestjs/config` and export a typed interface:

```typescript
import { registerAs } from '@nestjs/config';

export interface FooConfig {
  bar: string;
}

export default registerAs('foo', (): FooConfig => ({
  bar: process.env.FOO_BAR || 'default',
}));
```

Configs are loaded in `app.module.ts` via `ConfigModule.forRoot({ load: [...] })`. Env vars are validated in `src/config/env.validation.ts` using Joi.

### Error handling

`AllExceptionsFilter` (`src/common/filters/`, set in `main.ts`) gives every error one shape, `{ statusCode, message, ... }`. Nest exceptions keep their body, so extra fields such as `code` and `retryAfterSeconds` reach the apps. Requests Express could not read (bad JSON, bad URL encoding, too large) get a plain sentence instead of the parser's wording. Anything else is logged with its stack and answered 500 with `SERVER_ERROR_MESSAGE`, never internal details. Throw Nest exceptions with a plain sentence and, where the apps act on it, a `code`. `handleError` (`@/common/error-handlers/error.handler`) is the scaffold's older helper for catch blocks.

### Validation

`OneMessageValidationPipe` (`src/common/pipes/`, set in `main.ts`; never Nest's stock `ValidationPipe`) runs with `whitelist`, `forbidNonWhitelisted`, `transform` and `enableImplicitConversion`. Each failing field gets one sentence: the first rule that failed, reading decorators top to bottom. A field that was not sent never gets a size rule (`maxLength`, `min`, `arrayMaxSize`, …): our own written sentence wins, then a built-in rule. An unknown field is "`<field>` is not a field this request takes." Write a `message` on each rule, top rule first.

### Request helpers

- `@ReqContext()` gives `{ ipAddress, userAgent }` for audit rows and terms acceptances; `@ActiveSessionId()` the session id the access token belongs to (filled from Day 3).
- `forEachDue({ label, fetchBatch, cursorOf, handle })` (`src/common/helpers/for-each-due.helper.ts`) is the hourly sweep helper: keyset batches of 100, and one row's failure is logged and counted without stopping the rest.
- `testToolsOn()` (`src/common/helpers/test-tools.helper.ts`) is on outside production, or with `TEST_TOOLS_ENABLED=true` (`false` turns it off anywhere). Every `/dev/...` module is registered in `app.module.ts` only when it is on. `/dev/core-check` (Day 2 checks) is throwaway: delete it once Days 4–8 give real routes for these.
- `withTimeout(promise, ms, label)` gives up on slow work without cancelling it. `escapeLike(text)` makes search text safe in `LIKE`/`ILIKE … ESCAPE '\'`.

### Pagination

Tables take `PaginationQueryDto` (`page` from 1, `limit` 10 by default and at most 100, optional `search`) and return `Paginated<T>` = `{ data, meta: { itemsPerPage, totalItems, currentPage, totalPages } }` from `PaginationProvider`. The database sorts, cuts and counts: always order on a unique column last (e.g. `created_at DESC, id DESC`). Website Load More lists may return `{ items, total, page, limit }`; keep one shape per kind. Responses are wrapped in `{ data }` by `DataResponseInterceptor`, so a page arrives as `{ data: { data, meta } }`.

### Idempotent writes

Booking, money, quote, package and form writes take an `Idempotency-Key` header: `@IdempotencyKey() key` checks it (1–100 characters, `[A-Za-z0-9_-]`, otherwise 400 `idempotency_key_invalid`). Inside the write's transaction, call `MutationIdempotencyService.execute(manager, actorId, operation, key, payload, work)`. It takes an advisory lock on (actor, operation, key) and stores the answer in `mutation_keys` with the write. A retry with the same body gets the first answer; the same key with a different body is 409 `idempotency_key_reused`. The website and admin send a fresh key per user action and reuse it on retry.

### Request logging

Every HTTP request is logged by `LoggerMiddleware` (`src/common/middleware/logger.middleware.ts`), wired globally in `app.module.ts` via `configure()` + `forRoutes('*')`. On response finish it logs `method url status durationMs - ip`: 2xx/3xx at `log`, 4xx and slow requests (>1000ms) at `warn`, 5xx at `error`. Swagger (`/api`) and `/health` paths are skipped; request/response bodies are never logged.

### Response transformers

Outgoing responses pass through a global, extensible transformer pipeline. `ResponseTransformInterceptor` (global `APP_INTERCEPTOR`) runs every transformer registered under the `RESPONSE_TRANSFORMERS` token (`src/common/transformers/`). To add a global transformation, implement `ResponseTransformer` (`transform(payload) => payload`) and add it to that array in `app.module.ts` — no interceptor changes needed.

The first transformer, `AssetUrlTransformer`, expands relative asset paths into full URLs. Mark asset fields with `@AssetUrl()` (`src/common/decorators/asset-url.decorator.ts`) and set `APP_URL` (the server's public base URL) in the env; the transformer prepends it, skipping already-absolute URLs and empty values. Matching is by field **name** (responses are plain objects by the time the interceptor runs), so keep asset field names distinctive.

```typescript
@Entity()
export class User {
  @AssetUrl()
  @Column()
  profileImage: string; // 'uploads/x.jpg' → 'https://api.example.com/uploads/x.jpg'
}
```

### Throttling

Everything lives in `src/throttle/` (global `ThrottleModule`) and is configured by `throttle.config.ts`. Counters are in Redis (`ThrottleStore`, an atomic Lua script, keys under `THROTTLE_KEY_PREFIX`), so they are shared by every instance and survive a restart. Every layer **fails open**: if Redis does not answer within 300 ms the request is allowed and the failure logged (at most once a minute), and the store skips Redis for the next 5 seconds so an outage does not slow every request. A blocked key is refused without counting.

`THROTTLE_ENABLED` switches every layer: on when `NODE_ENV=production`, off otherwise, unless set to exactly `true` or `false` (staging sets `true`). Durations ending in `_MS` are milliseconds. A request meets the layers in this order:

1. **Per-IP tiers** — `IpThrottlerGuard` (extends the library `ThrottlerGuard`), a global guard before authentication, counted per controller handler: `ip-short` 30 / 10 s, `default` 300 / 60 s, `ip-long` 3000 / 1 h. A route's `@Throttle({ default: { limit, ttl } })` replaces the `default` tier only; the other tiers still apply.
2. **Authentication.**
3. **Per-account tiers** — `UserThrottlerGuard`, a global guard after authentication, counted across routes and IPs (keys `user:<id>:<tier>` and `admin:<id>:<tier>`): `user-medium` 300 / 60 s and `user-long` 6000 / 1 h, each blocked 5 minutes once over. Members and admins have separate budgets; requests with no account pass.
4. **Service budgets** (Day 3) — `LoginAttemptsProvider` (5 failed sign-ins per IP + email in 5 min, 20 per email in 1 h; scopes `user` and `admin`) and `ResendBudgetProvider` (3 verification-email requests per address per 15 min, counted before the account lookup).

Rules for new code:

- Any new route that checks a password by email must run the check inside `loginAttempts.guard(ip, email, scope, check)`. Only `UnauthorizedException` counts as a failure. User login and admin login already do; password reset calls `clearAccount`.
- A webhook is exempted with `@SkipAllThrottles()` (`src/throttle/decorators/`): Postmark (Day 3), Stripe Identity (Day 9), Stripe payments, accounts and connect. A bare `@SkipThrottle()` skips the `default` tier only. Signature and Basic-auth checks stay regardless.
- Every refusal is 429 with `{ statusCode, message, retryAfterSeconds }` and a `Retry-After` header. Request-rate refusals use `TOO_MANY_REQUESTS_MESSAGE` ("Too many attempts just now. Please wait a moment and try again."); a budget refusal (Day 3) is `BudgetExceededException(message, retryAfterMs)`.
- To try throttling locally, start a copy with `THROTTLE_ENABLED=true`.

### Client IP behind a proxy

`req.ip` (audit log, terms acceptance, throttling, request log) comes from `X-Forwarded-For`. `TRUST_PROXY_HOPS` (default 1) is the number of reverse proxies in front of the API and sets Express `trust proxy` in `main.ts`; every proxy must pass the header (`deploy/nginx.example.conf`).

### Redis & caching

A global `RedisModule` (`src/redis/`) provides a shared `ioredis` client (`REDIS_CLIENT`) built from `redis.config.ts` (`REDIS_URL`, default `redis://localhost:6379`; connects lazily so app boot stays clean without Redis). Inject `CacheService` to cache values — `get`/`set(key, value, ttlSeconds?)`/`del`, or `wrap(key, factory, ttlSeconds?)` for get-or-set. This client is the shared Redis foundation for caching and other Redis-backed features.

### Queues (BullMQ)

Background jobs run on BullMQ (`@nestjs/bullmq`), configured in a global `QueueModule` (`src/queue/`) from `REDIS_URL` (its own connection, `maxRetriesPerRequest: null`; keys under `QUEUE_PREFIX`). Queues: `default` (`QueueService.enqueue(name, data, opts?)`) and `domain-events`. Add a queue in `queue.constants.ts` and `BullModule.registerQueue`, and its `@Processor` (extending `WorkerHost`) in the module that owns the work.

`APP_ROLE` says what a process does: `all` (the default when unset: one process serves HTTP and runs the jobs, as locally and on staging), `api` (HTTP only) or `worker` (jobs only, `npm run start:worker`; `start:worker:dev` locally). A processor is registered only where `runsJobs()` is true: list it as `...(runsJobs() ? [MyProcessor] : [])`. `main.ts` and `worker.ts` import `config/load-env` first, so `APP_ROLE` and `testToolsOn()` are read correctly while modules load. Each entry refuses the wrong role.

### Sessions and public auth

Every login opens a `user_sessions` row (`SessionService`, `src/auths/providers/session.service/`). Access and refresh JWTs carry the session id (`sid`) and a type (`typ: 'access' | 'refresh'`); guards reject the wrong type and any revoked or expired session, so logout takes effect immediately. `POST /auth/refresh-token` rotates the session inside a row-locked transaction; presenting an already-rotated refresh token revokes the whole session family. `POST /auth/logout` revokes one session, `POST /auth/logout-all` all of them; password reset revokes every session and password change every session but the current one.

Signup (`POST /users/signup`) takes `role` (`customer` | `provider`, never `admin`) and `termsAccepted: true`, creates a `pending_verification` account and emails a 6-digit code (`EmailVerificationProvider`: SHA-256 hashed per row, 15-minute expiry, 5 attempts, replaced by each new code). `POST /auth/verify-email` activates the account; `POST /auth/resend-verification` and `POST /auth/forgot-password` answer identically whether or not the email exists. Policy values and per-route throttles live in `src/auths/constants/auth-policy.constants.ts`.

Route helpers for later plans: `@RequireVerifiedEmail()` (403 unless the email is verified and the account active) and `@Roles(...UserRole)` (403 for other roles). Suspended/deactivated accounts get 403 from the bearer guards and cannot log in or refresh. `@ActiveSessionId()` and `@ReqContext()` (IP + user agent) are in `src/common/decorators/`.

In `NODE_ENV=development` only, `MailsService` also logs verification codes and reset links so the flow works before SMTP is configured.

### Account lifecycle

`GET /users/me` returns the signed-in account plus `restrictions` (`takeoverReview`, `payoutHold`); `PATCH /users/me` updates name and phone (E.164; `null`/`''` clears it). It also takes `avatarFileId`: the id of a `profile_image` the user uploaded with `POST /files` (400 for anyone else's file or another purpose), `null` to remove the photo, omitted to keep it; the replaced photo's file is soft-deleted. Account reads return `avatarFileId` and `avatar`, a signed link valid for one hour (`FilesService.getProfileImageUrl`, null if storage is unreachable) — the sign-in response carries only the id. `POST /users/me/deactivate` needs the password and sets `deactivated` — nothing is deleted, every session is revoked. It answers 409 with the `obligations` list while any registered obligation is open.

A customer's saved addresses (`/users/me/addresses`) may carry `latitude`/`longitude` (a pair, six decimals), `placeId` (only with coordinates) and the server-set `coordinatesFetchedAt`, which moves only when the coordinates change; a save without coordinates clears all four. Google's terms are believed to limit keeping Places/Geocoding coordinates to 30 days — refreshing or clearing old ones is a follow-up for when something reads them.

Other modules register "does this account still owe anything?" checks with `AccountObligationsService.register({ source, check })` (`src/users/providers/account-obligations.service/`) from `onModuleInit`; Plans 3/5 add the booking and dispute checks. A check that throws blocks deactivation rather than allowing it. `AccountStateService.getPayoutHold(userId)` is the payout-hold query for Plan 5 (held for an open takeover flag, suspended, or deactivated).

Admin routes (`@Auth(AuthType.Admin)`): `POST /admin/users/:id/suspend`, `/reinstate`, `/deactivate` (also `@RequireElevatedAdmin()`), `/takeover-flag`, and `POST /admin/account-flags/:flagId/resolve`. Each takes a reason, runs in one transaction with its `admin_action_log` row via `AuditLogService.record(entry, manager)` (`src/audit/`), and never targets admin accounts. Suspend/deactivate return the open obligations for admin review; they are not blocked by them.

An open `account_takeover` flag signs the account out everywhere and freezes sensitive mutations: put `@BlockDuringTakeoverReview()` (`src/users/decorators/`) on any route that changes credentials, profile, payment methods or payout details. Login, reads and the emailed password reset stay open so the owner can recover the account.

Account/security emails go through `MailsService.sendSecurityNoticeEmail(email, name, SECURITY_NOTICES.X, audit)`.

### Email delivery

Every `MailsService.send…` method returns at once and sends in the background: no request waits on SMTP, and a failed send never undoes the action it reports. Do not `await` them, and call them only after the transaction commits. Each takes a `MailAudit` (`actorId` — the user themself or the acting admin — plus `recipientId` and `ipAddress`); a failed send is logged and written to `admin_action_log` as `email.delivery_failed` (target: the recipient, `afterState.email`: the kind of email, `reason`: the mail server's error). The code or link an email carried is never recorded. `inviteSent` on the admin invite routes means the invite was issued, not delivered.

Emails share one Bachi layout (2026-10-13, `docs/plans/2026-10-13-email-templates-brand.md`): each template in `src/mails/templates/` is `partials/top` + its content + `partials/bottom`, built from `partials/button|code|note|detail|list`, in the website's colours and Manrope. Table layout with `bgcolor` for Outlook; the adapter inlines styles but keeps the `<style>` block (phones, dark mode) and never fetches remote CSS. `deliver()` attaches the gold logo (`templates/assets/bachi-logo.png`, shown as `cid:bachi-logo`) and passes `siteUrl`/`helpUrl` to every template. A dev server started before a new folder under `templates/` existed does not copy it — restart it.

### Admin identity and guardrails

There is no public admin signup. The first admin comes from `npm run seed:admin`; every other admin is created by an elevated admin through `POST /admin/admins` (email, name, tier — no password). The account starts `pending_verification` with an unusable password hash, and the new admin gets an emailed link (`ADMIN_URL/set-password?token=…`, 72 hours, single use) that goes through the ordinary `POST /auth/reset-password`; using it activates the account. `POST /admin/admins/:id/resend-invite` issues a fresh link and cancels the earlier one.

Admin tokens are signed with `JWT_SECRET_ADMIN`, so admins use their own session routes: `POST /admin/login`, `POST /admin/refresh-token`, `POST /admin/logout`, `GET /admin/me`. The public `/auth/refresh-token` and `/auth/logout` reject admin tokens and vice versa. Login DTOs only require a non-empty password; the password rule (`PASSWORD_PATTERN`) is enforced where a password is set.

Tier rules live in the backend only. `@RequireElevatedAdmin()` (with `@Auth(AuthType.Admin)`) reads `adminTier` from the database user on every request, so a tier change applies to tokens already issued. `AdminTeamController` (`/admin/admins`: list, create, resend invite, `PATCH :id/tier`, suspend, reinstate) is elevated-only at class level. An admin cannot change their own tier or suspend themselves, and `AdminTeamProvider` locks every active elevated admin (in id order) at the start of each change so the last one can never be demoted or suspended, even by two concurrent requests.

Every state-changing admin endpoint writes its `admin_action_log` row through `AuditLogService.record(entry, manager)` inside the same transaction as the change. New admin endpoints must do the same; a spec should assert the audit call and that a failed audit write rolls the change back.

Read endpoints for the panel are in `AdminDirectoryController` (both tiers): `GET /admin/users` (`role`, `status`, `search`, `page`, `limit` ≤ 100; never lists admins), `GET /admin/users/:id`, `GET /admin/account-flags` (optional `userId` for one account's flags), `GET /admin/audit-log`, `GET /admin/dashboard/summary`. `ADMIN_URL` (default `http://localhost:5173` outside production) is used for CORS and for admin invite/reset links; a forgot-password request from an admin gets a link to the admin panel.

### Legal documents and acceptance

Legal text lives in `legal_document_versions` as immutable Markdown with a SHA-256 `content_hash`; a database trigger rejects any edit or delete, and only `is_current` may move. `npm run seed:legal` publishes version `draft-1` of the Terms of Service, Privacy Policy, Provider Terms and Booking Terms (`booking_agreement`) from `src/database/seeds/legal/*.md` where a document has no version yet (idempotent). Sign-up works with or without it: the checkbox names only published documents and the account accepts those (a document published later is asked for at the next sign-in, Provider Terms included for providers via `signupTermsFor(role)`). E2E suites call `seedLegalDocuments(db)` after running migrations.

An elevated admin publishes a new version with `POST /admin/legal/documents/:type/versions` (`LegalPublishProvider`: label unique per document, text must differ from the current version, a material change needs a `changeSummary`, body ≤ 90,000 characters, audited). `requiresReacceptance: true` is a material change; `false` is notice-only. Public reads: `GET /legal/documents`, `GET /legal/documents/:type`, `GET /legal/versions/:id`.

`legal_documents.type` is text: one of the four built-in `LegalDocumentType` values or a custom document's slug (`^[a-z0-9]+(-[a-z0-9]+)*$`, ≤ 80, reserved: `terms`, `privacy`, `provider-terms`, `booking-terms`, `terms-of-service`, `privacy-policy`, `booking-agreement`); route `:type`s go through `ParseLegalDocumentKeyPipe`. `GET /admin/legal/documents` always returns the four built-ins first (`id: null` until published), then custom documents with `isBuiltIn`, `archivedAt`, `versionCount` and `currentVersion`; `GET /admin/legal/documents/:type/versions` pages a document's versions, newest first (an unpublished built-in returns an empty page). `LegalDocumentAdminProvider` owns `POST /admin/legal/documents` (`name`, optional `slug`), `POST …/:type/archive` (`reason` 10–500), `POST …/:type/restore` and `DELETE …/:type` (`reason` 10–500; removes the custom document with every version, live or archived — migration `AllowCustomLegalVersionDelete` lets the version guard delete a custom document's versions but never a built-in's; the audit entry keeps each deleted version's label and hash) — elevated, row-locked, audited as `legal_document.create|archive|restore|delete`, refusals carry `code` (`legal_document_exists|built_in|archived|not_archived`). Custom documents publish as minor, are never accepted (400), and public reads skip archived ones.

`TermsAcceptanceService` (`src/legal/providers/terms-acceptance.service/`) owns acceptance; `terms_acceptances` rows are append-only:

- `acceptForSignup(manager, userId, context, types, shown?)` — called inside the signup transaction; records the published documents among `types` (Terms and Privacy; Provider Terms too for a provider) with IP and user agent, never refusing for an unpublished one. `shown` is the signup DTO's `shownTerms` (what the checkbox named): a published document missing from it answers 409 `SIGNUP_TERMS_CHANGED` and creates no account.
- `getStatus(userId, types?)` — `pending` (never accepted, or a material version published since the newest one accepted) and `notices` (minor updates).
- `accept(user, versionIds, context)` — behind `POST /legal/acceptances` (`accepted: true` required). Only current versions; a superseded one is 409 with `code: TERMS_VERSION_SUPERSEDED`.
- `recordBookingAcceptance(input, context, reqContext, manager?)` — for Plans 3/4 at checkout and provider acceptance; stores the rendered agreement and the terms snapshot exactly as shown. `listForBooking(bookingId)` returns them for both parties.

Put `@RequireAcceptedTerms()` (`src/legal/decorators/`) on routes that start something new — a booking request, accepting a booking, a payment. With no arguments it requires the Terms and Privacy Policy; provider routes pass `LegalDocumentType.TERMS_OF_SERVICE, LegalDocumentType.PROVIDER_TERMS`. It answers 403 with `code: TERMS_ACCEPTANCE_REQUIRED` and the `pending` list. Never put it on reads, existing-booking routes or payouts: earned money is not withheld to force acceptance. The module using it must import `LegalModule`.

`GET /users/me` carries `termsAcceptanceRequired`. Own history: `GET /legal/acceptances`, `GET /legal/acceptances/status`, `GET /legal/acceptances/:id` (with the exact text). Admin lookup: `GET /admin/legal/acceptances?userId=&email=&bookingId=` and `GET /admin/legal/acceptances/:id`.

### Files (private uploads)

`FilesModule` (`src/files/`) stores uploads in S3 and records each one in `file_objects`. Other tables and API clients hold the file **id** — never a storage key or URL.

- `POST /files` (multipart: `purpose`, `file`) → a reference (`id`, `purpose`, `mimeType`, `sizeBytes`, `originalName`). Rules per purpose live in `FILE_POLICY` (`constants/file-policy.constants.ts`): allowed types, size limit and which roles may upload. The type is detected from the file's bytes (`detectMimeType`); the client's name and Content-Type are ignored. 403 wrong role, 413 too large, 415 type not allowed.
- `GET /files/:id/url` → a 5-minute signed link. Owner and admins (either token) only; everyone else gets the same 404 as a missing file. `DELETE /files/:id` is an owner-only soft delete — the stored object stays until the Plan 8 retention rules.
- To let someone else read a file (e.g. both parties of a dispute), register a rule from `onModuleInit`: `FileAccessService.register({ source, canRead(file, viewer) })`. A rule that throws denies.
- Other modules attach files with `FilesService.findActive(id)` and must check `ownerId`/`purpose` themselves.

Storage sits behind the abstract `StorageProvider`; `S3StorageProvider` is the runtime implementation and tests override it with `InMemoryStorage` (`src/test-utils/file.fixtures.ts`), so no test touches the bucket. Env: `AWS_REGION`, `AWS_S3_BUCKET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, optional `AWS_S3_ENDPOINT` (S3-compatible store) and `AWS_S3_KEY_PREFIX` (default `bachi/<NODE_ENV>`). Without them the app still boots and uploads answer 503. **The bucket must block public access** — signed links mean nothing on a publicly readable bucket.

### Domain events and analytics

`EventsModule` (`src/events/`, global) is the shared event contract.

- Every event is declared twice in `domain-event.registry.ts`: its payload type in `DomainEventPayloads` and its `version`, `analytics` flag and Joi schema in `DOMAIN_EVENTS`. Names are `area.action` (`user.signed_up`). Payloads carry ids and enums only — no emails, names or free text. Bump `version` when a payload changes.
- Publish **after** the transaction commits: `DomainEventsService.publish(name, payload, { actorId })`. It never throws and returns `null` for an invalid payload. Events travel as one envelope (`id`, `name`, `version`, `occurredAt`, `actorId`, `payload`) on the `domain-events` BullMQ queue; if Redis does not answer within 2s the event is handled in-process instead.
- Handle events by registering from `onModuleInit`: `DomainEventDispatcher.register(name | '*', handlerId, handler)`. `handlerId` must stay stable — each (event, handler) pair runs once (`IdempotencyService` in `src/events/providers/`: Redis `SET NX` while running, then `done` for 7 days), so a redelivered job only reruns handlers that failed. If Redis does not answer, the handler runs anyway. Delivery is therefore at-least-once: a handler with lasting effects must also guard itself (as `analytics_events.event_id` is unique).
- Retry convention for jobs: `EVENT_JOB_OPTIONS` — 5 attempts, exponential backoff from 2s, failed jobs kept. A malformed event fails once without retry.
- Events marked `analytics: true` are stored in `analytics_events` by `AnalyticsRecorder`; Plan 8 adds PostHog/GA4 forwarding as further handlers.

`QUEUE_PREFIX` (default `bull`) namespaces BullMQ keys and the handler claims, so two copies of the app can share one Redis without taking each other's jobs.

### Admin alerts

`AdminNotificationsModule` (`src/admin-notifications/`, global) stores alerts for the admin team; Day 16 adds the bell, `/notifications` and live delivery.

- Every kind is declared in `admin-notification-kinds.ts` with its `section` (`needs_action` or `updates`), `audience` (`all` or `elevated`) and `urgent` flag; the row copies them.
- `AdminNotificationsService.notify({ kind, sourceKey, title, body, href? }, manager?)`: pass the transaction's manager so the alert commits or rolls back with the decision it reports. `sourceKey` names what it is about (`provider-application:<id>:submitted`); a repeated key stores nothing. `href` is an admin panel path.
- `notifySafely(input)` is for webhooks and jobs, outside any transaction: it never throws, so the alert never fails the work.

### Platform settings

`PlatformSettingsService` (`src/settings/`) is the one way to read them: `current()` gives the values, `currentVersion()` the version, note and saver too (both take an optional manager). Rows of `platform_settings_versions` are never updated or deleted (a trigger refuses it): a change is a new version. Version 1, "Starting values", is written by its migration (provider commission 8%, customer service fee 7%), the same as `DEFAULT_SETTINGS` (`settings/constants/platform-settings.constants.ts`). The defaults also fill any group a version lacks, and an empty table reads as version 0. Add a group to `PlatformSettingsValues` and `DEFAULT_SETTINGS` with its feature. Saving comes with the admin routes on Day 4. `BOOKING_RESPONSE_HOURS` (24) is a code constant, not a setting.

### Local infrastructure (Docker)

`docker-compose.yml` spins up Postgres and Redis for local development (values default to `.env.example`, overridable via `.env`). Start them with `npm run docker:up` (`docker compose up -d`) and stop with `npm run docker:down`. The app then connects via `DATABASE_*` and `REDIS_URL`.

### Controller patterns

- Swagger decorators: `@ApiTags`, `@ApiOperation`, `@ApiResponse`, `@ApiBody`, `@ApiBearerAuth`
- Auth: `@Auth(AuthType.None)` for public endpoints, `@ApiBearerAuth()` for protected
- Use `@ActiveUser()` decorator for accessing the authenticated user

### Function length

A single function must not exceed **300–350 lines**. If a function is growing large — from `if/else`/conditional logic or just doing too much — split it into smaller, focused functions. Several small functions are always preferred over one large 350-line function:

```typescript
// ❌ One long method with branches
async handle(type: 'create' | 'update') {
  if (type === 'create') {
    // 20 lines
  } else {
    // 20 lines
  }
}

// ✅ Two focused methods
async handleCreate() { ... }
async handleUpdate() { ... }
```

### File size limits

- No provider or service file may exceed 350-400 lines. If logic is complex, split it into separate action provider files (e.g. `create-order.provider.ts`, `cancel-order.provider.ts`).
- Reusable utility functions shared across modules belong in `src/common/helpers/`.

### Entity organization

- If a module has a single entity, it lives at the module level (e.g. `feature/feature.entity.ts`).
- If a module has multiple entities, create an `entities/` folder and place each in its own file (e.g. `feature/entities/order.entity.ts`, `feature/entities/order-item.entity.ts`).

### Seeders

Seeders live in `src/database/seeds/` and are standalone `ts-node` scripts -- they do **not** bootstrap the NestJS application. They connect to the database directly via a raw `DataSource`, load env vars using `dotenv`, and must be run with `tsconfig.seed.json` (which overrides `module` to `commonjs` to avoid `nodenext` issues).

Run the admin seeder:

```bash
npm run seed:admin
```

Seeder credentials are controlled by `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in the active env file. `SEED_ADMIN_NAME` (default `Bachi Admin`) is the admin's name; re-running the seeder fills it in on an existing admin that has none.

When creating a new seeder:

- Place it at `src/database/seeds/<name>.seeder.ts`
- Use relative imports (no `@/` aliases)
- Load env conditionally: `const env = process.env.NODE_ENV || ''; dotenv.config({ path: path.resolve(process.cwd(), env ? '.env.${env}' : '.env') })`
- Define `DataSource` inline with explicit entity list and `synchronize: false`
- Check for existing record before inserting (idempotent)
- Call `dataSource.destroy()` in both early-return and success paths
- Export nothing — end with `seed().catch((err) => { console.error('Seeder failed:', err); process.exit(1); })`
- Add a corresponding `seed:<name>` script in `package.json` following the same pattern as `seed:admin`

### Migrations

Schema changes ship as TypeORM migrations in `src/migrations/`; `synchronize` stays off. The CLI loads `src/database/data-source.ts`, built from `buildDataSourceOptions()` in `src/config/typeorm.config.ts`. Scripts default to `NODE_ENV=development`; on staging the compiled `npm run migration:run:prod` runs them.

```bash
npm run migration:generate --name=AddThing   # diff entities against the configured DB
npm run migration:run                        # apply pending migrations
npm run migration:revert                     # undo the last migration
npm run migration:show                       # list applied/pending
npm run migration:create --name=AddThing     # empty migration to write by hand
```

Constraints TypeORM cannot express (expression indexes, triggers) are hand-written in the migration; declare such indexes on the entity with `synchronize: false`. Name constraints explicitly (`pk_`, `uq_`, `fk_`, `idx_`, `chk_` + table) in both the migration and the entity. UUID defaults use `gen_random_uuid()` (`uuidExtension: 'pgcrypto'`, no extension install). Check a new migration by hand: `migration:run`, `migration:revert`, `migration:run` again. Day 2's migrations are hand-written, because the scaffold's account entities are not migrated until Days 3–4 and `generate` would pick them up.

### Env files

Selected by `NODE_ENV`: `.env.development`, `.env.production`, etc. Fallback: `.env`.

## Testing

No automated tests: do not write, update or run them (see the root `CLAUDE.md`). All test files were removed on 2026-10-12; the project owner tests by hand.

## Skills

Project skills live in `.claude/skills/`. Each skill is a directory containing a `SKILL.md` with YAML frontmatter (`name`, `description`) and step-by-step instructions.

| Skill                                                                                  | Description                                                                                                                            |
| -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| [add-aws-s3](.claude/skills/add-aws-s3/SKILL.md)                                       | Adds AWS SDK + S3 uploads module to the project                                                                                        |
| [add-stripe](.claude/skills/add-stripe/SKILL.md)                                       | Adds Stripe SDK, config, webhooks, and optional connected accounts                                                                     |
| [add-sockets](.claude/skills/add-sockets/SKILL.md)                                     | Adds Socket.IO WebSockets with JWT auth, gateway, and injectable SocketService                                                         |
| [write-dockerfile](.claude/skills/write-dockerfile/SKILL.md)                           | Generates a multi-stage Dockerfile and .dockerignore for the project — asks for app name and port first                                |
| [github-workflow-docker-deploy](.claude/skills/github-workflow-docker-deploy/SKILL.md) | Creates a GitHub Actions workflow to build and deploy a Docker image via SSH — asks for environment, env file path, app name, and port |
| [create-unit-tests](.claude/skills/create-unit-tests/SKILL.md)                         | Creates comprehensive unit, controller, and E2E tests for a module — identifies edge cases and asks for confirmation before writing    |

### Provider onboarding from the dashboard

`src/provider-applications/` owns provider onboarding (design: `docs/provider/2026-10-02-dashboard-onboarding-design.md`). Provider signup creates a `provider_profiles` row and a `draft` `provider_applications` row in the signup transaction (`ensureApplication`), records the Terms, Privacy Policy and Provider Terms (`PROVIDER_SIGNUP_TERMS`), and takes the optional `phone` and `businessName`.

**No stage blocks sign-in.** `stageOf(applicationStatus)` maps `draft` → `setup`, `pending` → `in_review`, `approved` → `active`, `rejected` → `rejected`; `GET /users/me` carries `provider: { stage, done, reference }` for providers. Put `@RequireApprovedProvider()` (`decorators/`) on every route that acts on a live listing — it answers 403 `code: provider_not_approved` with the `stage`. `/provider/profile/*` carries it. E2E suites that need an active provider call `approveProvider(db, email)` from `src/test-utils/provider.fixtures.ts`.

The provider's own listing is under `/provider-applications/me` with the ordinary session and `@Roles(provider)`: `GET me`, `PUT me/profile | packages | availability | insurance`, `POST me/insurance/:categorySlug/proof`, `POST me/submit`, `POST me/revise` (a rejected or changes-requested application becomes a new draft holding a copy of its snapshot; the decided row is never edited). Sections live in the application's `snapshot` (`interfaces/application-state.interface.ts`), save in any order, and every save answers 409 `application_already_submitted` unless the stage is `setup`. `sectionStatus` (`helpers/section-status.helper.ts`) decides which sections are done — it is what the dashboard ticks and what submit requires (409 `application_sections_missing` with `sections`). A package saved on the checklist may carry `maxGuests`, `minHours` and `minimumSpendCents` (optional, Settings' bounds, asked by the sign-up form too; stored only when sent, a 0 minimum spend included), and approval copies them onto the live package (`PackageImportService`).

Availability is a per-day `schedule` — `[{ day: 'fri', from: '17:00', to: '23:00' }, …]`, one entry per working day, each with its own hours (`PUT me/availability`; every day's finish must be after its start, a day appears once, the API stores them Monday first). A day not listed is not worked. Migration `PerDayAvailability` converted applications saved with one shared set of hours (`days`, `hoursFrom`, `hoursTo`).

Category answers have one source: the category forms. `ServiceFormsService.currentOf(slugs)` (`src/forms/`) gives each category's current profile and package forms, their live questions and `requiresInsurance`; `validateFieldValues` (`categories/helpers/`) checks answers against them, and each stored set keeps the `formVersion` it was checked against (profile answers the profile form's; packages `answers` + `formVersion`, the package form's). A section whose answers predate the current version reports not done until it is saved again, unless they still fit. Dropping a category from the profile drops its packages, certificate and proof file.

Admin review (`@Auth(AuthType.Admin)`, both tiers) is under `/admin/provider-applications`: list (`status`, `search`; rows carry `sectionsSaved`), `counts`, detail, `:id/history` (a page of that provider's applications, this one included, newest first, `latest` on the newest — `ApplicationHistoryProvider`), `:id/insurance/:categorySlug/proof` (signed link), `:id/approve` (optional `note` and `insurancePolicyIds`), `:id/reject` (`reason`, 10–1000 chars) and `:id/request-changes` (`reason` plus `sections`, one or more of `profile|services|packages|availability|insurance|photos`). List rows and the detail carry `cycle` (1 for a first submission, then each resubmission); the detail adds `previousDecision`, each earlier row's `requestedSections` and `createdAt`, and `policiesAtSubmission` — the provider's insurance policies created by `submittedAt` (none for a draft), each without its later reviews, since a policy never changes once sent. A decision locks the row, updates the application and profile, and writes `provider_application.approve|reject` to the audit log in one transaction; the email and domain event follow the commit and never undo it. Approval also approves the pending insurance the listing needs (`InsuranceEligibilityService.policiesNeededForApproval`: pending policies that would meet a blocking category's required cover today that approved cover does not). The detail lists them as `insuranceToApprove`; the request must name exactly those ids in `insurancePolicyIds` (409 `insurance_changed` otherwise), a standard admin gets 403 while any are needed, and each is approved through `PolicyReviewProvider` — the same write as `POST /admin/insurance/policies/:id/review` — before `assertApprovalEligible` runs. The listing's audit row carries `approvedPolicyIds`; design in `docs/plans/2026-10-06-task-4-insurance-design.md` (Listing approval). Application emails use `MailsService.sendApplicationNoticeEmail` with the copy in `constants/application-notices.constants.ts`.

Review feedback (design: `docs/superpowers/specs/2026-10-08-application-review-feedback-design.md`): a change request stores `requested_sections` on the decided row; `revise` copies them onto the new draft, whose `resaved_sections` grows as each checklist save clears its flags (`SECTION_CLEARS` in `helpers/review-sections.helper.ts`; `POST /provider/insurance/policies` clears `insurance` through `markResaved`). Submit answers 409 `requested_sections_outstanding` with `sections` until every flag is re-saved. `GET me` carries `review` (the decision being answered) until the provider resubmits. The notification handler reads the reason and sections from the application row; event payloads stay ids only.

Not built: Stripe payout setup (`payoutStatus` is always `not_started`), a packages table (packages stay in the snapshot until Plan 2 Task 3).

### Provider identity verification (Stripe Identity)

`src/identity/` (spec `docs/superpowers/specs/2026-10-12-provider-identity-verification-design.md`) runs Stripe Identity's hosted document check: `driving_license | id_card | passport`, live capture, matching selfie. `identity_verifications` keeps one row per try (`open | processing | verified | failed | canceled`; the last three are final) with the session id, failure code and the verified first and last name only — never the hosted URL, images, document number or birth date. `provider_profiles.identity_extra_tries` counts admin-granted tries. Status is derived, never stored (`summarise` in `helpers/identity-summary.helper.ts`): verified if any try passed, else the latest try's state; three failed tries plus extras; abandoned or canceled tries do not count.

- Provider routes (`@Roles(provider)`, every stage): `GET /provider/identity` (reconciles from Stripe at most every 30 s while a try is waiting; Stripe down changes nothing) and `POST /provider/identity/attempts` → `{ url }` (profile row lock, 409 `identity_verified|identity_processing|identity_starting|identity_no_tries_left`, 429 after 5 starts an hour, 503 `identity_unavailable`; idempotency key per try).
- Webhook: `POST /webhooks/stripe/identity` (`@SkipAllThrottles`, `STRIPE_IDENTITY_WEBHOOK_SECRET`, raw body via `rawBody: true` in `main.ts`). The event only names the session; the verdict is read back from Stripe. `claimWebhookEvent` (`src/stripe/helpers/`, unique `stripe_webhook_events.event_id`) and the result commit in one transaction — Plan 4 reuses both and the global `STRIPE_CLIENT`.
- Every result goes through `ApplyVerdictProvider.apply` (bell notification in the same transaction, `sourceKey identity:<try>:<status>`) then `announce` (email after commit).
- Manual review: without Stripe keys the views report `mode: 'manual'` and a try is a request for an admin. `POST /admin/identity/providers/:userId/review` (`decision: verified | not_verified`, `reason` 10–500; also in Stripe mode) marks a waiting try (or, for verified, a failed one) through `ApplyVerdictProvider.review`, storing `reviewed_by_admin_id` / `review_reason` (migration `AddIdentityManualReview`), audit `identity.manual_review`; 409 `identity_nothing_to_review` otherwise.
- Admin (both tiers): `GET /admin/identity/providers/:userId`, `POST …/:userId/extra-try` (`reason` 10–500, only once every try is used; audit `identity.extra_try_granted`). Application rows and detail carry `identityStatus`; approving without `verified` and without a `note` is 422 `identity_reason_required`, and the audit row records `identityStatus` and `approvedWithoutIdentity`.
- Other modules read status with `IdentityStatusService.summaryFor(userId, manager?)` / `statusesOf(userIds)` (stored data only, safe inside a transaction).
- Env: `STRIPE_SECRET_KEY`, `STRIPE_IDENTITY_WEBHOOK_SECRET`, `IDENTITY_PROVIDER=stripe|fake` — optional everywhere for now (staging runs without them). Without both keys the fake provider runs (manual mode): no Stripe page opens and an admin decides each request; outside production `POST /dev/identity/:verdict` (`verified|failed|processing|canceled`, not registered in production) also applies a result to the signed-in provider's latest try. Local webhooks: `stripe listen --events identity.verification_session.verified,identity.verification_session.requires_input,identity.verification_session.processing,identity.verification_session.canceled --forward-to localhost:3800/webhooks/stripe/identity`.

### Insurance policy amounts

A policy lists the services it covers (`categoryIds`) and one amount per service and cover type (`coverages: [{ categoryId, key, amountCents }]`, required on submit; `helpers/policy-coverage.helper.ts` checks each line names one of the policy's services and a cover type that service asks for, once). Cover type keys are not unique across categories (most start as `general-liability`, and a renamed cover keeps its key), so every reader goes through `policyLine(payload, categoryId, key)`: the line for that service, or, on a policy sent before amounts were per service, the line with that key and no `categoryId`, which counts for every service on the policy. Policy views carry `coverageLines` (service and cover type names) for display.

### Insurance expiry notices

`InsuranceExpiryService` (`src/insurance/providers/`, plan `docs/plans/2026-10-13-insurance-expiry-notices.md`) warns approved, active providers about approved policies that are within their categories' warning period (`warningDays`, the largest when a policy covers several) or have ended (`insuranceToday()`, New York). A policy is skipped once the provider has sent a later policy for one of its services that is pending, approved or awaiting updated proof (`RENEWAL_SENT_SQL`). The rules are SQL fragments in `helpers/insurance-expiry.sql.ts`, shared by every reader. `InsuranceExpiryProcessor` runs `check()` on the `insurance-expiry` queue every hour through a BullMQ job scheduler registered at boot (not awaited, so the server starts without Redis): one bell notice per policy and state (`sourceKey insurance-policy:<id>:expiring|expired`, inserted `ON CONFLICT DO NOTHING`), and an email (`MailsService.sendInsuranceNoticeEmail`) only when that notice was new. `GET /provider/insurance/expiry` gives the dashboard the same list. `GET /admin/insurance/policies?status=expiring_soon|expired` lists approved policies not yet replaced by an approved later one (`RENEWED_SQL`), soonest or most recently ended first; every admin list row carries `renewalSent`.

### Service categories and their forms

`src/categories/` owns admin-defined categories (`service_categories`: permanent `slug`, name, description, `icon`, optional `image_file_id`, optional `tax_code`, `is_active`, `display_order`) and their website pages; categories are never deleted, only deactivated. **Questions live only in `src/forms/`** (spec `docs/superpowers/specs/2026-10-12-category-package-booking-forms-design.md`): every category has a profile form (subcategories → sections → questions), a package form and a booking form (sections → questions), each published as immutable versions (`category_forms` holds the current version; `form_versions` and its child tables are guarded by `catalog_reject_mutation()`), edited as one draft per form. `src/forms/readers/` is how everything reads them: `currentFormVersions`, `formDocumentAt` (a published version, cached per process by row id), `serviceFormAt` / `serviceFormsOf` (live documents and questions). Fixed package fields are code (`src/package-forms/constants/fixed-package-sections.constants.ts`, which the admin's fixed-field list also derives from); fixed booking fields are in `src/forms/constants/fixed-fields.constants.ts`.

Publishing a form (`FormDraftService.publish`) locks the form row and the category row. A package form publish is refused before anything is written if it breaks a published service page (`assertPublishedStyleDependencies`) and notifies providers with packages in the category (`package-form:<id>:<version>`); a profile form publish notifies approved providers offering the category (`category:<id>:profile:<version>`, "View new version" in Settings). Package and booking publishes never touch profile versions.

Routes: public `GET /categories` and `GET /categories/:slug` (the category only), `GET /categories/:slug/forms/:kind` and `GET /categories/:slug/forms/:kind/versions/:version` (live parts only). Admin reads for both tiers under `/admin/categories` (list and `:id` carry `formVersions` and `fieldCount`, the live questions on all three forms) and the form routes under `/admin/categories/:id/forms/:kind`. Elevated-only writes, each audited in its transaction: `POST /` (created inactive with its three forms at version 1; the body has no slug — `nextFreeCategorySlug` in `helpers/category-slug.helper.ts` makes it from the name under an advisory lock, adding `-1`, `-2`… while a category, a deleted one included, or a website page holds it), `PATCH :id` (details; the slug is permanent), `POST :id/activate` (the profile form must pass the publish rule), `POST :id/deactivate` (reason of 10+ characters). Website pages: `GET /admin/category-pages` (both tiers; `page`, `limit` ≤ 100, `search` on page name or address, `categoryId`) lists every category and service page as `Paginated<WebsitePageRow>` (`CategoryPageIndexService`, `helpers/category-page-index.helper.ts`; each row carries `url`, FRONTEND_URL + `/categories/<slug>`, and `live`: published in an active category) and `GET /admin/category-pages/:pageId` reads one row; writes stay on `/admin/categories/:id/pages/:pageId`. A service page is created with `POST /admin/categories/:id/pages` (`name`, `expectedOperationRevision`): the server makes its permanent address from the name with `nextFreeCategorySlug` (under `lockCategorySlugs`, the same rule as a new category) and starts its draft wording with that name. Pages keep no history: there are no `history` or `restore` routes for them, and no category `operations` route. A page's wording lives only on its `category_pages` row (`draft_content`, `published_content`); `draft_revision_id`/`published_revision_id` are random tokens for save conflicts and image addresses, and `category_page_revisions` was dropped by migration `RemoveCategoryPageRevisions` (2026-10-12, `docs/plans/2026-10-12-remove-category-page-revisions.md`); `seed:categories` writes the wording onto the page. Category pages are the only website content; the editable services banner (`category_settings`, `category-settings/services-index` routes) was removed by migration `RemoveServicesBanner` — the web app's `/categories` banner is fixed wording. A service page's selector names a public, filterable choice of the package form (`placement: 'package'`); search filters are the public, filterable choices of the profile form (`placement: 'provider'`) and package form, and only `GET /category-pages?include=filters` (the search screens) reads the forms for them — it adds `filters` and `formVersions`, so a search link from before a publish asks for a new search. Other page reads skip the forms, except a service page's tie, which is checked against its category's package form.

A photos answer is checked twice: `validateFieldValues` accepts uuids within the bounds, then `FilesService.assertOwnedBy` (called wherever answers are saved, via `photoIdsOf`) refuses any id that is not an active `service_photo` file of the signed-in provider. An answer is public only while its question is public in both the version answered and the current one.

Every launch category's profile questions are in `src/database/seeds/categories/provider-field-sets.data.ts` (Hibachi's on Chef under `hibachi_` keys), its package questions in `src/database/seeds/packages/package-questions.data.ts` and booking ones in `category-seed.data.ts`; `launchForms` (`seed-category-forms.ts`) turns them into each category's version-1 forms, with `category-structure.data.ts` giving the profile subcategories (Chef → "Your Cooking", "Hibachi"; a subcategory is shown by its name — there is no separate heading) and the reviewed public flags coming from `public-field-allowlist.data.ts`. Seed questions are `SeedQuestion`s (`seed-question.interface.ts`).

Other modules ask `CategoriesService.assertActiveSlugs(slugs)` (400 unless every slug is an active category) — the provider application's service step does. Add-ons, service area, travel fees and availability are built-in package/provider features, not category fields. Pricing structure, party size, minimum booking and photos are asked in each category's provider-level set too, because the client's reviewed screens ask them there; packages still carry the real prices.

`npm run seed:categories` creates the five launch categories (Chef, DJ, Bartender, Photographer, Waitstaff / Servers) that do not exist yet, with their three forms at version 1, and never changes one that does; the categories are in `src/database/seeds/categories/category-seed.data.ts`. Finally it saves the launch wording (`src/database/seeds/categories/public-page-import.data.ts`) as an unpublished draft, with no pictures, on every category and service page that has none yet, authored by the oldest elevated admin (run `npm run seed:admin` first); pages an admin has edited are preserved. The seeders upload no pictures and need no S3 (removed 2026-10-13): a page needs its card picture before it can be published, so an admin adds one in Website pages and publishes it, and category pictures are set in the admin panel. `npm run seed:category-pages` is the same import on its own (dry-run unless `--apply`). E2E suites that save an application's service step call `seedCategories(db)` after the migrations.

Category images use `FilePurpose.CATEGORY_IMAGE`, which only admins may upload (`POST /files` accepts admin tokens for it). Reads return a one-hour signed link from `FilesService.getImageUrl(fileId, purpose)`, or `null` when there is none or storage is unreachable.

- `src/package-forms/` builds each category's package form as providers fill it in (`PackageFormView`: the fixed sections, with the package form's live sections where "About this package" sits) from a package form version, per stage (`signup` | `catalog`; Visibility is Settings-only). `PackageFormsService` gives the current form, one at a version, `stableSince` (the oldest version since which the view is unchanged) and `changes` in words; providers read `GET /package-forms?stage=&categories=` and `GET /package-forms/changes?stage=&category=&from=`. Packages and provider applications validate against it with `validatePackageAgainstForm` (fixed fields and the questions; answers to questions no longer asked are dropped) and stamp `formVersion`. A Settings save that sends a stale `formVersion` gets 409 `package_form_changed`; editing a package moves it to the current form. Every provider package is listed read-only under `/admin/packages`. Package photos are off for now (`PACKAGE_GALLERY_ENABLED = false`): the Package gallery section is left out of `BUILT_IN_SECTIONS`, so neither form asks it and a package saved meanwhile stores no gallery, and `PackagePublicService` publishes no gallery photos (stored ones stay in the database). Set it to `true` to bring the gallery back.

### Provider profile

`src/provider-profiles/` is the public profile an approved provider edits at `/pro/profile`. It lives on `provider_profiles` (the entity stays in `provider-applications/entities/`): display name, location, blurb, about, years of experience, reply time, `category_slugs`, `service_areas`, `specialities`, `languages`, the travel charge (`travel_charge_type` `none|flat|per_mile`, free radius, amount) and `max_travel_miles`. The photo is the account photo (`users.avatar_file_id`).

Routes are `@Roles(UserRole.PROVIDER)` — only an approved provider holds a session: `GET /provider/profile`, and one save per page section, each returning the whole profile: `PATCH /provider/profile/about`, `/services` (categories must pass `CategoriesService.assertActiveSlugs`; lists are trimmed and de-duplicated) and `/travel-charges` (`none` stores zeros; the free radius cannot exceed `max_travel_miles`). Saves carry `@BlockDuringTakeoverReview()`, take effect immediately and publish `provider.profile_updated` with the section.

The first time a profile is opened, `ProviderProfileService` copies its first values from the newest approved application (`profileFromApplication`, keeping only categories that are still active) and sets `profile_seeded_at`, so it happens once. Rating and review count are returned as `null` and `0` until reviews exist.

Public search (`GET /providers/search`, `ProviderSearchService`) filters in memory, then counts and pages. Its optional `date` (`YYYY-MM-DD`, the web app's "When") drops providers who do not work that weekday or are inside their notice period — never today (`keepAvailableOn` in `helpers/provider-date-availability.helper.ts`, mirroring the web app's `isDateBookable`). The cursor carries the date, so a next page cannot mix dates. Its `guests` bucket (`1-10` … `100+`) keeps a provider when one of their listed packages — in a searched service, when one is chosen — takes a party in that range: the package's minimum guests (1 when unset) is not above the bucket and its maximum (any when unset) not below it (`guestRanges` on each record, `matchesGuests` in `helpers/provider-search.helper.ts`).

Admins read an approved provider's live profile with `GET /admin/providers/:userId/profile` (`ProviderProfileAdminProvider`, both tiers; 404 for anyone else): the profile as last saved in Settings, its availability (`ProviderAvailabilityService.get`: the approved application's until the provider saves their own; providers cannot block single dates — removed 2026-10-12, migration `RemoveAvailabilityBlocks`) and `updatedAt`. It never locks or writes: an unopened profile is shown with the values it will open with (`ProviderProfileService.firstValues`). The application's `snapshot` stays what was submitted.

### Custom quotes

`src/custom-quotes/` (spec `docs/superpowers/specs/2026-10-11-custom-quote-packages-design.md`) keeps five tables — requests, immutable revisions, immutable offers, append-only events, private drafts — guarded by triggers (`protect_custom_quote_request`, `check_custom_quote_offer_revision`, `catalog_reject_mutation`). One provider per action (`submit-request`, `revise-request`, `send-offer`, `decide-quote`, `quote-drafts`, `quote-reads`); every write locks the provider profile, then the request, and records its `custom_quote_events` row and notification (`sourceKey` `quote-event:<event id>`) in the same transaction. Time comes from `QUOTE_CLOCK`; prices, limits and event timing from `@bachi/quote-pricing`. Read models return `allowedActions` and `notices`; failures carry a `code` (`quote_invalid` with `issues`, every other one 409). `CustomQuotesService.getAcceptedSnapshot` is the contract Plan 3 books from. Tests: helper specs beside the code and `test/custom-quotes-*.e2e-spec.ts`.
