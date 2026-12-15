# Week 1 (days 1–5): foundation

**Goal:** three empty apps become a working platform: accounts sign up with an email code, sign in, reset passwords; admins sign in with two-step sign-in; every write is audited; legal documents are versioned; staging is live.

**Milestone M1a (Friday 18 December, Day 5):** on staging, a customer and a provider can sign up, verify, accept the terms and sign in; an admin can sign in and see the audit log and the Legal page.

In every week file, `specs/` means `docs/superpowers/specs/` and each name ends in `-design.md`.

---

## Day 1 (Mon 14 Dec): read, request, scaffold

**Read first:** `docs/specification.md` (all of it, 476 lines), `docs/requirements/00-project-overview.md`, `01-user-roles-and-auth.md`, `docs/plans/00-implementation-plan-index.md`, the root `CLAUDE.md`.

**Build**
- Send the key and account requests from `02-setup-and-house-rules.md` before 10:00.
- Create the monorepo on Node 22 as npm workspaces: the root `package.json` lists `backend/` (NestJS 12), `web-app/` (Next.js 16, App Router, Tailwind 4), `admin/` (Vite, React 19, Tailwind 4), `packages/quote-pricing` and `packages/category-ui`. Shared ESLint and Prettier, `@/*` path alias in each.
- The two shared packages, filled on the days that need them:
  - `@bachi/quote-pricing`: quote price, add-on price, travel charge, event-time window and quote limits, used by the API and the website so both get the same cents.
  - `@bachi/category-ui`: the category page components and brand CSS, used by the website and the admin preview.
- `backend/docker-compose.yml` with PostgreSQL and Redis; `npm run docker:up` in `backend/`.
- Env files by `NODE_ENV` (`.env.development`, `.env.example`), Joi validation of every variable at boot. Required from day one include `JWT_SECRET_ADMIN` and `TWO_FACTOR_KEY` (32 random bytes, base64: `openssl rand -base64 32`).
- Bring the design system in: brand colours (`#F9D5A4` gold, `#0D0D0C` ink), fonts, the logo from `docs/assets/brand/`, light and dark themes. Look at `docs/design-system/` and `docs/screens/`.
- Website shell on the design system: header and footer, the static pages `/how-it-works`, `/trust-safety`, `/help` and `/provider` (become a partner), and a cookie notice placeholder (the real notice comes on Day 11).
- Website error pages: app-wide `not-found.tsx`, `error.tsx` (with Try Again), `global-error.tsx` and `loading.tsx`. An offline dialog that retries with backoff, has Try Now and closes with a short "You're back"; an outage screen when the API is down, never a blank page. Each section's own `error.tsx` is added with its pages (Day 11 on).

**Done when**
- [ ] All three apps start locally with one command each and show a placeholder page
- [ ] The backend refuses to boot with a missing env variable and names it
- [ ] The key requests are sent and written in a tracking list
- [ ] The website header, footer and static pages show in the light and dark themes
- [ ] With the API stopped, the site shows the outage screen; with the network off, the offline dialog

**If behind:** finish the static pages and the error pages first thing on Day 2, before its own work.

---

## Day 2 (Tue 15 Dec): backend core, admin alerts, settings

**Read first:** `backend/CLAUDE.md` sections Architecture, Conventions, Throttling, Client IP behind a proxy, Redis, Queues, Domain events, Migrations, Seeders, `specs/2026-10-28-admin-notifications` (the stored alerts only).

**Build**
- `config/` (one `registerAs` factory per area), `database/data-source.ts`, migration scripts (`generate`, `run`, `revert`, `show`).
- `common/`: error filter, response transformer, request logging, the `forEachDue` sweep helper, decorators (`@ActiveUser`, `@ReqContext`, `@ActiveSessionId`, `@AssetUrl`), and `testToolsOn()` (`common/helpers/test-tools.helper.ts`: on outside production, or with `TEST_TOOLS_ENABLED=true`; every `/dev/...` route is registered only when it is on). `@Auth(AuthType…)` and the global `AuthenticationGuard` belong to `auths/` (`auths/decorators/auth.decorator.ts`) and come on Day 3.
- `common/pipes/one-message-validation.pipe.ts`: the global `OneMessageValidationPipe` (extends `ValidationPipe`; `whitelist`, `forbidNonWhitelisted`, `transform`, `enableImplicitConversion`), set in `main.ts`, never Nest's stock pipe (QA B33-14).
  - One sentence per field: the first rule that failed, so rules sharing a sentence never repeat it.
  - A field that was not sent never gets a size rule (`maxLength`, `min`, `arrayMaxSize`, …): our own written sentence wins, then a built-in rule that is not about size.
- `common/pagination`: `PaginationQueryDto` (`page` 1, `limit` 10 by default) and `Paginated<T>` = `{ data, meta: { itemsPerPage, totalItems, currentPage, totalPages } }` for tables, sorted and counted in the database. Website Load More lists may return `{ items, total, page, limit }`; keep one shape per kind.
- `common/idempotency`: `MutationIdempotencyService.execute(manager, actorId, operation, key, payload, work)` and the `mutation_keys` table.
  - Booking, money, quote, package and form writes take an `Idempotency-Key` header (1–100 characters, `[A-Za-z0-9_-]`; otherwise 400).
  - It takes an advisory lock in the transaction. A retry with the same body gets the first answer; the same key with a different body is 409.
  - The website and admin send a fresh key per user action and reuse it on retry.
- `redis/` (shared ioredis client, `CacheService`), `queue/` (BullMQ, `QueueService.enqueue`) and a worker entry `worker.ts`. `APP_ROLE` is `all` (the default when unset: one process serves HTTP and runs the jobs, as locally and on staging), `api` or `worker` (production's split, out of scope here).
- `events/`: the domain event registry (payload type + version + Joi schema), `DomainEventsService.publish` after commit, the dispatcher with idempotent handlers, `analytics_events`.
- `throttle/`: counters in Redis that fail open after 300 ms; `THROTTLE_ENABLED` is on in production, off elsewhere unless set to `true` (staging sets it).
  - Per-IP tiers on every request, signed in or not (`IpThrottlerGuard`, a global guard that runs before authentication, counted per route): `ip-short` 30 / 10 s, `default` 300 / 60 s, `ip-long` 3000 / 1 h. A route's `@Throttle` replaces `default` only.
  - Then, for signed-in requests, per-account tiers (`UserThrottlerGuard`, after authentication, counted across routes and IPs; members and admins have separate budgets): `user-medium` 300 / 60 s, `user-long` 6000 / 1 h (blocked 5 minutes).
  - Client IP from `X-Forwarded-For` with `TRUST_PROXY_HOPS` (default 1).
  - `@SkipAllThrottles()` (`throttle/decorators/`) exempts a route from every tier. It goes on every webhook controller: Postmark (Day 3), Stripe Identity (Day 9), Stripe payments, accounts and connect (later). A bare `@SkipThrottle()` skips only the `default` tier. Signature and Basic-auth checks still apply.
- `admin-notifications` (no UI yet): `admin_notifications`, `admin_notification_reads`, the kinds catalogue and `AdminNotificationsService.notify(input, manager?)` (`kind`, `sourceKey`, `title`, `body`, `href`; joins the caller's transaction; a repeated `sourceKey` stores nothing). `notifySafely(input)` for webhooks and jobs never fails the work. Every later day that alerts admins calls it; day 16 adds the bell, the `/notifications` page and live delivery.
- A throwaway `/dev/core-check` controller (registered only when `testToolsOn()`) so today's checks have routes:
  - `GET /dev/core-check/items`: a small table paged with `PaginationQueryDto` → `Paginated<T>`, sorted and counted in SQL.
  - `POST /dev/core-check/items`: a write through `MutationIdempotencyService.execute` with the `Idempotency-Key` header.
  - `POST /dev/core-check/alert?rollback=true|false`: calls `notify` inside a transaction that commits or throws.
  - `POST /dev/core-check/event`: publishes a test domain event.
  - Day 4 marks it `@AuditSkip()`; delete it once Days 4–8 give real routes for these.
- `settings`: versioned platform settings (`platform_settings_versions`, rows never updated or deleted, a database trigger refuses it), read through one service (`PlatformSettingsService`, `current()` / `currentVersion()`). The migration that creates the table writes version 1 ("Starting values"): provider commission 8%, customer service fee 7%; the same values are the code defaults (`DEFAULT_SETTINGS` in `settings/constants/platform-settings.constants.ts`), used if the table is empty. Other groups arrive with their features. Saving a new version comes with the admin routes on Day 4. The provider's 24-hour response time is a code constant (`BOOKING_RESPONSE_HOURS`), not a setting.

**Done when**
- [ ] A migration creates and reverts cleanly
- [ ] A test event published from the dev core-check route is stored once in `analytics_events`, even when the job is delivered twice
- [ ] On the dev core-check routes: the table returns `Paginated<T>` 10 at a time, sorted and counted in the database
- [ ] On the dev core-check routes: a write sent twice with the same `Idempotency-Key` changes data once; the same key with a different body is 409
- [ ] On the dev core-check routes: an alert written in a transaction that rolls back leaves no row; the same `sourceKey` twice stores one
- [ ] After the migrations, the settings service reads version 1 ("Starting values", 8% and 7%)

---

## Day 3 (Wed 16 Dec): accounts, email, security notices, Postmark webhook

**Read first:** `backend/CLAUDE.md` Sessions and public auth, Throttling (service budgets), Account lifecycle, Email delivery, Change email, `specs/2026-10-27-p16-email-and-reviews` (the Postmark webhook part).

**Build**
- `users`: sign-up with role `customer` or `provider` (never admin), date of birth (18+), `termsAccepted`, status `pending_verification`.
- `auths`: login, `user_sessions`, access and refresh tokens with session id and type, refresh rotation in a row-locked transaction (a reused refresh token ends the whole family), logout, logout everywhere, forgot and reset password (link valid 60 minutes; ends every session), change password (ends every other session).
  - 6-digit email code (hashed, 15-minute expiry, 5 tries). The email also has a Verify My Email button (`/verify-email?token=` → `POST /auth/verify-email-link`), with verified, expired (send a new one) and unknown states.
  - Password rule `PASSWORD_PATTERN` = `/^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*#?&])[A-Za-z\d@$!%*#?&]{8,}$/`: 8 or more characters, at least one letter, one number and one of `@$!%*#?&`, and no other characters (no space, dash or full stop). Message `PASSWORD_RULE_MESSAGE`: "Use 8 or more characters, with a letter, a number and one of @$!%*#?&". The same pattern goes in the website's and the admin's form checks (`lib/validations/schemas.ts`), wherever a password is set.
  - "Remember me" issues a 30-day refresh token (`JWT_REMEMBER_ME_REFRESH_TOKEN_TTL`) that every renewal keeps (`user_sessions.remember_me`), on the website and the admin.
  - `@RequireVerifiedEmail()`: an unverified customer can sign in and browse; booking routes use the guard later.
- Sign-in protection (`throttle/providers/`):
  - `LoginAttemptsProvider`: 5 failed sign-ins per IP and email in 5 minutes, 20 per email in 1 hour, admin scope separate. Wrong passwords on the email-change step (Day 12) count too, and so do wrong two-step codes at sign-in. Change password and deactivate check the password but stay out of this lock.
  - `ResendBudgetProvider`: 3 verification emails per address per 15 minutes, and 30 seconds between sends.
  - Per-route limits from `AUTH_THROTTLE` (per IP, a minute). Every route that checks a password against the 5-try lock is set above it, so the lock's own message shows: sign-in 20, admin sign-in and its code step 10 (the repo's 5 equals the lock, so a 6th quick try gets the general limit), email change 10. Others: sign-up 5, verify 5, resend 5, forgot password 3, reset 5, refresh 20, change password 5, deactivate 5, admin invite 10.
  - A budget refusal is 429 with `retryAfterSeconds`; the message names the limit only and the apps add "Try again in …".
- `mails`: Postmark SMTP through `@nestjs-modules/mailer` and EJS, one branded layout (`partials/top` + content + `partials/bottom`, the gold logo PNG attached inline as `cid:bachi-logo`).
  - Every `send…` method returns at once and sends in the background: never awaited, and called only after the transaction commits.
  - Each email gets an `email_log` row (queued, then sent or failed). A failed send is not retried: it is marked failed in `email_log`. Each send method already takes a `MailAudit` (`actorId`, `recipientId`, `ipAddress`); Day 4 connects it to `audit_log`. The code or link an email carried is never recorded.
  - In development the code and reset link are also logged.
- Account: `GET /users/me` with `restrictions` (`takeoverReview`, `payoutHold`, from `AccountStateService`).
  - Create the `account_flags` table and entity today (`reason` `promo_abuse|account_takeover|safety|other`, `status` `open|dismissed|actioned`), so `takeoverReview` reads open `account_takeover` rows. Day 5 adds the routes that open and resolve flags, the sign-in refusal and the Flags queue.
  - Profile editing, open obligations and deactivation come on Day 6 with the Settings pages (the photo needs Day 4's uploads).
- Website: `/register`, `/verify-email`, `/login`, `/forgot-password`, `/reset-password`; token storage and silent refresh; protected route groups `(customer)` and `(provider)`.
- Security notice emails through `MailsService.sendSecurityNoticeEmail` and `SECURITY_NOTICES` (profile, email, deactivation, suspension, takeover review, two-step changes). The "Wasn't you?" box appears only where someone else could have made the change.
- Postmark webhook `POST /webhooks/postmark` (Basic auth `POSTMARK_WEBHOOK_USER`/`PASSWORD`, both unset → 401; `@SkipAllThrottles()`; Day 4 marks it `@AuditSkip()`): delivery, hard bounce and spam complaint move the `email_log` row.
  - A hard bounce or complaint sets `users.email_bounced_at`/`email_bounce_kind`, emails admins and rings the admin bell `email_bounced` (`notifySafely`, Day 2). The website shows a "We couldn't reach you" banner.
  - It clears when the person presses the banner's button (`POST /users/me/email-problem/clear`, audited `me.email_problem_cleared`), when a later email to that address is delivered, or when they change their email (Day 12).

**Done when**
- [ ] Sign up and type the code letter by letter. A provider lands signed in; a customer lands on "Email verified" (`/verify-email?status=verified`) with Sign In. The email's button verifies too.
- [ ] A wrong code 5 times locks the code; "send again" refused keeps the box and the typing and shows why
- [ ] A 6th wrong password within 5 minutes shows the lock's message with "Try again in …", never the general limit
- [ ] Forgot password answers the same for a known and an unknown email; reset signs out every other browser
- [ ] Sign-up sent without `email` names the missing email, never "must be shorter than or equal to 254 characters"; each field gets one sentence
- [ ] Every email appears in `email_log`; a failed send shows as failed there
- [ ] A bounced address shows the banner on the next page load
- [ ] The banner's button clears it, and a later delivered email clears it too

---

## Day 4 (Thu 17 Dec): admins, files, audit log, Admins screen

**Read first:** `backend/CLAUDE.md` Admin identity and guardrails (including Admin two-step sign-in), Files; `specs/2026-10-14-audit-log-every-action`; `docs/admin-capabilities.md`, `backend/CLAUDE.md` Admin identity and guardrails (the Admins screen).

**Build**
- `admin`: admin accounts in `users` with tier `standard` or `elevated` (`AdminTier`).
  - Own routes and secret: `POST /admin/login`, `/admin/refresh-token`, `/admin/logout`, `GET|PATCH /admin/me`, tokens signed with `JWT_SECRET_ADMIN`. Public auth routes refuse admin tokens and the other way round.
  - `POST /admin/forgot-password` and `/admin/reset-password`; an admin's reset link opens the admin panel (`ADMIN_URL`).
  - `seed:admin` creates the first admin and refuses without `SEED_ADMIN_EMAIL` and a `SEED_ADMIN_PASSWORD` that meets `PASSWORD_PATTERN`.
  - `@RequireElevatedAdmin()` (with `@Auth(AuthType.Admin)`) reads the tier from the database on every request, so a tier change applies to tokens already issued.
- Admin settings routes (`settings-admin.controller.ts`, every admin reads, elevated admins save): `GET /admin/settings` (the version in force and who saved it), `GET /admin/settings/history` (10 a page, newest first, each with what it changed) and `PUT /admin/settings` (elevated only; `{ expectedVersion, values, note }`, note 5–500 characters).
  - The save takes an advisory lock and writes the next version. 409 `settings_changed` if someone saved first; 400 `settings_unchanged` if nothing changed. Audited `settings.update` inside its transaction.
  - Day 6's Fees & limits shell, Day 15's cards and Day 29's full page all use these routes.
- Admin two-step sign-in, required for every admin (requirement change 67): shared `src/two-factor/` with `user_two_factor` (TOTP secret encrypted with `TWO_FACTOR_KEY`, hashed backup codes, `last_used_step` so a code works once).
  - Without it, the password returns a session with `twoFactorSetupRequired: true`, and `AdminGuard` refuses everything except `@AllowBeforeTwoFactor()` routes (`GET /admin/me`, `GET /admin/me/two-factor`, `POST /admin/me/two-factor/setup|confirm`) with 403 `two_factor_setup_required`.
  - With it, `POST /admin/login` answers `{ twoFactorRequired, challengeToken }` and `POST /admin/login/two-factor` takes a code or backup code (wrong ones count in the admin lock-out).
  - Admins can never turn it off. The elevated reset of another admin's comes with the Admins screen.
- `files`: `POST /files` (multipart `purpose`, `file`) into a private S3 bucket, recorded in `file_objects`; tables keep the file id, never a key or URL.
  - Rules per purpose in `FILE_POLICY`: allowed types (JPEG, PNG, WebP, PDF, depending on purpose), size (5 or 10 MB) and uploader roles. The type is read from the bytes; refusals are 403 wrong role, 413 too large, 415 wrong type.
  - `GET /files/:id/url` gives a 5-minute signed link to the owner and admins only (anyone else gets 404). Other modules grant reads with `FileAccessService.register`.
  - `GET /files/urls?ids=` signs up to 24 files at once (`url` is null for a file the viewer can't read).
  - `DELETE /files/:id`: an owner-only soft delete, audited `file.removed`; the stored object stays in the bucket.
  - Without the S3 env the app boots and uploads answer 503.
- `audit`: `audit_log` (append-only by a database trigger) and `ActionAuditInterceptor` (the innermost global interceptor), which records every POST, PUT, PATCH and DELETE by admins, providers, customers and visitors as succeeded, refused (with the message shown) or failed (error class only).
  - Details come from `sanitizeAuditDetails`: never passwords, codes, names, emails, addresses or free text. Plus IP and user agent.
  - Every write route carries `@AuditAction('area.verb', { entity, idParam | idFromResult, insideOnSuccess? })` or `@AuditSkip()`; `AuditCoverageCheck` names any route with neither at boot. Each new name goes into `admin/src/shared/lib/audit/auditActionCatalogue.ts`.
  - Admin writes record their row inside the change's own transaction (`AuditLogService.record(entry, manager)`, `insideOnSuccess: true`).
  - Reads: `GET /admin/audit-log` (`area`, `actor`, `outcome`, `email`) and `GET /admin/users/:id/history`.
  - Connect Day 3's `MailAudit`: a failed send is also written as `email.delivery_failed` (outcome failed, target the recipient, the kind of email, the mail server's error).
- Admin app:
  - Login (with Remember me) and its code step, two-step setup (`/two-step-setup`; every other screen sends an admin without it there), forgot password, reset password (`/reset-password?token=`, the emailed link) and set password (`/set-password?token=`, a new admin's 72-hour single-use invite link).
  - The admin's own Account page (`/account`): name and photo (`PATCH /admin/me`), change password (`PUT /admin/change-password`; the admin's other sessions are signed out) and the two-step panel, where New Backup Codes gives ten new codes after a current app code (`POST /admin/me/two-factor/backup-codes`).
  - Layout (side menu, top bar, theme switch, ink and gold logos by theme).
  - The shared table component (server pages, search, filters, sort as query parameters, cards under 800 px of room).
  - The Audit log screen.
- Admins screen (elevated only):
  - Invite by email, name and tier. No password: the new admin gets a 72-hour, single-use link to `/set-password`, which activates the account. Resend invite cancels the earlier link.
  - Change tier, Suspend, Reinstate, and Reset two-step (reason, never your own).
  - Nobody changes their own tier or suspends themselves. Every active elevated admin is locked in id order, so the last one can never be demoted or suspended.

**Done when**
- [ ] A refused sign-in appears in the audit log with the message the person saw, and without the password
- [ ] A new admin's first sign-in must set up two-step sign-in; until then every other admin route answers 403 `two_factor_setup_required`
- [ ] An uploaded file opens only through a fresh signed link; a wrong type or size is refused with its own message
- [ ] The Audit log table pages, filters and searches on the server
- [ ] A failed email send (SMTP switched off) shows in the Audit log as `email.delivery_failed`, without the code or link
- [ ] On Account, New Backup Codes refuses a wrong app code and shows ten new codes for a right one
- [ ] An invited admin sets a password from the emailed link, which then no longer works
- [ ] The last active elevated admin can't be demoted or suspended
- [ ] An elevated `PUT /admin/settings` creates a new version and the old one is still readable in the history; a save with an old `expectedVersion` gets 409 `settings_changed`; a standard admin's save is refused

---

## Day 5 (Fri 18 Dec): legal documents, staging, takeover review, flags, are-you-human check

**Read first:** `specs/2026-10-12-legal-documents-admin`, `specs/2026-12-04-booking-terms-retired`, `docs/deployment.md`, `backend/CLAUDE.md` Legal documents and acceptance, `backend/CLAUDE.md` Account lifecycle (takeover review and account flags), `specs/2026-12-10-turnstile`.

**Build**
- `legal`: `legal_documents`, `legal_document_versions` (immutable, hashed), `terms_acceptances` (append-only: who, when, version, IP, user agent, context). Eight built-in documents: Terms of Service, Privacy Policy, Provider Terms and five one-sentence tick boxes (ID Check Consent, Authorized to Host, Alcohol Confirmation, Provider Alcohol Acknowledgment, Message Monitoring Consent). Material versus notice-only versions.
- Sign-up names only published documents (`shownTerms`) and records them inside the sign-up transaction (`acceptForSignup`). A published document missing from `shownTerms` answers 409 `SIGNUP_TERMS_CHANGED` and makes no account; the form reloads the list.
- Anything published later is asked for at the next sign-in: `GET /users/me` carries `termsAcceptanceRequired`, `GET /legal/acceptances/status` lists `pending` and `notices`, and `/accept-terms` posts `POST /legal/acceptances` (`versionIds`, `accepted: true`). Only current versions are accepted; a superseded one is 409 `TERMS_VERSION_SUPERSEDED`.
- `@RequireAcceptedTerms()` (403 `TERMS_ACCEPTANCE_REQUIRED` with the `pending` list) goes only on routes that start something new, never on reads, existing bookings or payouts. The website sends that code to `/accept-terms`.
- `seed:legal` with placeholder text and the attorney's final versions in `src/database/seeds/legal/`.
- Website: `/terms`, `/privacy`, `/provider-terms`, `/legal/[slug]`; never shows the word "draft". `/booking-terms` permanently redirects to `/terms`.
- Admin: Legal page with the eight tabs (always listed, even before anything is published). Every write is elevated-only; standard admins only read.
  - Publish a version: label unique per document, text must differ from the current version, at most 90,000 characters; a material version needs a change summary.
  - Create, archive, restore and delete custom public documents (reason 10–500 for archive and delete). Custom documents publish notice-only and are never accepted.
- Admin: Terms acceptance screen (`/acceptances`): `GET /admin/legal/acceptances?userId=&email=&bookingId=` (exact email or a booking id, 10 a page) and `GET /admin/legal/acceptances/:id`, a detail window with the version, time, IP and the exact text.
- Staging: `backend/Dockerfile` (Node 22), `backend/deploy/` (`compose.staging.yml` with one `backend` service plus Redis, `APP_ROLE` unset; `deploy.sh`: migrate, seed legal, restart; `nginx.example.conf` with the websocket block), `.github/workflows/deploy-staging.yml` on pushes to `staging`, admin and website on Vercel.
  - Staging runs `NODE_ENV=production` (set in `compose.staging.yml`, with `DEPLOY_STAGE=staging`, `QUEUE_PREFIX` and `THROTTLE_KEY_PREFIX` = `bachi-staging`; `AWS_S3_KEY_PREFIX=bachi/staging` in its `.env`). So Swagger is off, throttling is on, codes are not logged, and the test-only `/dev/...` routes are registered only when `TEST_TOOLS_ENABLED=true` (Day 2's `testToolsOn()`).
- Takeover review: an `account_flags` row with reason `account_takeover` (table from Day 3), opened by `POST /admin/users/:id/takeover-flag` (reason, up to 2,000 characters) and closed by `POST /admin/account-flags/:flagId/resolve` (`status` `dismissed` or `actioned` plus a `note` of up to 2,000 characters, audited in its transaction; the Flags queue below, the account pages on day 26).
  - An open flag ends every session and refuses sign-in with "Reset your password to continue" (403 `account_takeover_review`). The emailed reset stays open, and the owner's reset closes the flag.
  - `@BlockDuringTakeoverReview()` goes on every route that changes credentials, profile, payment methods or payout details. Today, add it to the routes already built: Day 3's `POST /auth/change-password` and Day 4's `POST /files` and `DELETE /files/:id`. Routes built from Day 6 on carry it as they are written.
- Turnstile (`@HumanCheck()` interceptor, header `x-turnstile-token`, 400 `human_check_failed`, refusals audited; `TurnstileWidget` + `useHumanCheck` in each app) on website sign-up, sign-in and forgot password, and on admin sign-in and forgot password.
  - The server check is off while `TURNSTILE_SECRET_KEY` is empty; the widget is off while the site key is empty.
  - Turn it on site key first (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `VITE_TURNSTILE_SITE_KEY`, redeploy both apps), then the secret. A secret without the site keys refuses every sign-in.
- Flags (`/flags`), the account flags queue over `account_flags`: `GET /admin/account-flags`, 10 a page, filtered by status (Open, Dismissed, Actioned) or by one account (`userId`); each row shows its reason (promo abuse, account takeover, safety, other) and how long it has waited. Resolve opens a window: Dismissed or Actioned with a note (up to 2,000 characters), `POST /admin/account-flags/:flagId/resolve`, audited in its transaction. The account pages' Flags tabs read the same rows.

**Done when**
- [ ] Publishing a material Terms version makes a signed-in customer accept it at the next sign-in
- [ ] An admin finds a customer's sign-up acceptance by email and opens the exact text accepted
- [ ] A push to the `staging` branch deploys all three apps without a manual step
- [ ] Friday demo of M1a on staging
- [ ] A takeover flag signs the account out everywhere and sign-in answers "Reset your password to continue"; the owner's reset closes it
- [ ] Resolving a flag on Flags needs a note, and the flag leaves the Open filter

**If behind:** staging comes first and must be live before Day 6. The Flags queue and the are-you-human check are finished first thing on Day 6, before its own work.
