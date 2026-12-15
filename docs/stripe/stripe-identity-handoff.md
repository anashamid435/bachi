# Stripe Identity: implementation handoff

Inspected: 2026-10-02. This document explains an existing NestJS/Express + React integration so an agent can implement equivalent behavior in another project. Source paths are relative to the original project root. No original project name or absolute project path is required.

Separate **observed source behavior** from **porting improvements** below. This is source inspection, not verification of a live deployment. Stripe Identity verifies a person's identity; 
this document covers its hosted verification flow, not payments or payout onboarding.

## 1. End-to-end flow

1. The authenticated applicant requests a verification session from the backend.
2. The backend finds the applicant's identity-check record, rejects an already-passed check, and attempts to cancel any previous session.
3. The backend creates a Stripe document verification session requiring live camera capture and a matching selfie.
4. It stores the session ID, marks the check `in_progress`, and returns `{ sessionId, verificationUrl }`.
5. The frontend opens the Stripe-hosted URL in a new tab and keeps a fallback link in component state.
6. Stripe collects documents and the selfie on its hosted page. The app does not upload or store those images.
7. Stripe delivers a signed webhook to a dedicated Identity endpoint. The backend authenticates the original request bytes and correlates the result using the stored session ID.
8. The backend updates the check outcome, records history/audit information, and triggers relevant application side effects.
9. A checklist/status refresh also retrieves the session from Stripe while the local check is waiting, recovering results when a webhook is delayed or missing.

The return redirect and the user's “I've finished” action never establish successful verification. Only the authenticated Stripe webhook or a server-side Stripe retrieval supplies a verdict.

## 2. Dependencies and configuration

The source backend uses NestJS 11, Express, TypeORM/PostgreSQL, and the official Node `stripe` package (declared as `^22.4.0`). The Identity adapter creates `new Stripe(config.secretKey)`; it does not explicitly pin an API version. Adapt SDK selection to the destination and deliberately coordinate SDK/API/webhook event versions.

Identity configuration:

```dotenv
STRIPE_SECRET_KEY=sk_test_replace_me
STRIPE_IDENTITY_WEBHOOK_SECRET=whsec_replace_me
FRONTEND_URL=http://localhost:3000
STRIPE_IDENTITY_RETURN_PATH=/register
```

- `STRIPE_SECRET_KEY`: server-side API key. Keep it out of frontend bundles.
- `STRIPE_IDENTITY_WEBHOOK_SECRET`: signing secret for the dedicated Identity event destination. This is distinct from the payments endpoint's signing secret.
- `FRONTEND_URL`: trusted application origin.
- `STRIPE_IDENTITY_RETURN_PATH`: relative path on that origin; defaults to `/register` in the source. Replace it with the destination's verification/status page.

The source trims trailing slashes from the frontend origin and ensures the path starts with `/` before concatenation. It validates the return path as a relative URI; do not accept an arbitrary return URL from an untrusted client.

`isStripeIdentityConfigured(config)` requires both the API key and Identity webhook secret. The module injects the live adapter when both exist, regardless of development/staging environment. If credentials are missing, `mustUseRealAdapters()` forbids fake fallback when `NODE_ENV=production` and `ALLOW_FAKE_ADAPTERS` is not exactly `true`.

The source therefore has a staging escape hatch, not an unconditional production ban on fake adapters. For the destination, require live configuration in real production and restrict fake verification to explicitly isolated development/test environments.

## 3. Framework-independent provider interface

Keep provider calls separate from controllers and business rules:

```ts
type IdentityOutcome = 'passed' | 'failed' | 'pending';

interface IdentitySession {
  sessionId: string;
  verificationUrl: string | null; // null only for the development fake
}

interface IdentityWebhookEvent {
  sessionId: string;
  outcome: IdentityOutcome;
  eventId: string | null;
}

interface IdentityVerificationProvider {
  createSession(userId: string): Promise<IdentitySession>;
  cancelSession(sessionId: string): Promise<void>;
  getSessionOutcome(sessionId: string): Promise<IdentityOutcome | null>;
  parseWebhook(rawBody: Buffer | string, signature?: string): IdentityWebhookEvent | null;
}
```

`null` from `getSessionOutcome` means the provider could not be queried; do not convert a timeout or outage into failure. `null` from `parseWebhook` means a valid but irrelevant event. Failed signature verification must throw, not return the same result as an ignored genuine event.

## 4. Create a session on the backend

Observed Stripe call, with a generic metadata key substituted for the source's domain-specific `companionUserId`:

```ts
const session = await stripe.identity.verificationSessions.create({
  type: 'document',
  options: {
    document: {
      require_matching_selfie: true,
      require_live_capture: true,
      allowed_types: ['driving_license', 'id_card', 'passport'],
    },
  },
  metadata: { userId },
  return_url: trustedReturnUrl,
});

if (!session.url) throw new Error('Verification URL unavailable');
return { sessionId: session.id, verificationUrl: session.url };
```

The original adapter conditionally includes `return_url` when configured. Its metadata helps operators inspect the Stripe dashboard; webhook ownership is resolved by stored session ID, not metadata.

The source's `POST /vetting/identity/session` endpoint:

- Requires authentication, the applicant role, verified email, and an existing applicant profile.
- Takes the owner ID from authenticated request state, not a request-body user ID.
- Ensures the identity-check row exists.
- Returns HTTP 400 with `Identity is already verified` if its status is `passed`.
- Calls `cancelSession` when an old session ID exists, then creates a new session.
- Writes the new session ID and `in_progress` status before returning the response (normally HTTP 201).

The source uses its global HTTP throttling and has no special route-specific creation limit. In the destination, apply an appropriate per-account creation budget and prevent repeated concurrent creation.

**Porting improvements:** serialize creation/restart per applicant, use a stable Stripe idempotency key per intentional attempt, and persist an attempt/version record. The current cancel/create/write sequence is not transactional with Stripe; concurrent requests or a database failure can leave orphaned sessions or make the returned URL differ from the stored active session. Explicitly recover from those cases. Do not reuse one idempotency key for all future restarts.

### URL handling

Treat the hosted URL as transient access to an identity flow. Stripe describes it as short-lived, single-use, expiring after 48 hours, and restricted to the intended user. Avoid storing or logging it, including in HTTP instrumentation, and do not send it by email. [Stripe session object reference](https://docs.stripe.com/api/identity/verification_sessions/object).

The original project persists the session ID only and keeps the URL in frontend component state. A refresh loses that local launch link. Choose a deliberate resume/restart policy; the current create endpoint cancels the old attempt and creates a new one rather than retrieving a reusable URL.

## 5. Local persistence

The source stores Identity inside a broader `vetting_steps` table. Essential fields for a standalone equivalent:

```text
identity_checks
  id                        UUID primary key
  user_id                   owner foreign key
  status                    pending | in_progress | passed | failed
  stripe_identity_session_id nullable string
  created_at
  updated_at
```

The actual source has a unique `(companionUserId, stepType)` constraint, including one row where `stepType = identity`, and additional shared review/history fields. Its generic step enum also contains states used by other checks, such as `expired`.

Keep raw ID images, selfies, full verification reports, and `verified_outputs` out of local persistence. The source records session identifiers and normalized outcomes/statuses, plus operational audit/history data. It logs the provider's failure error code, not the entire Identity payload.

Use an indexed lookup for active Stripe session ID in the destination and enforce uniqueness where appropriate. Add an attempt ID/version for safe restarts and stale-event handling; the source entity does not declare a unique session-ID constraint.

Webhook replay records:

```text
processed_webhook_events
  id          UUID primary key
  source      string
  event_id    string
  created_at
  UNIQUE(source, event_id)
```

The source uses `source = identity`. The database unique constraint, not a check-then-insert query, arbitrates concurrent duplicate deliveries.

## 6. Signed webhook endpoint and raw body

Source route: `POST /vetting/webhooks/identity`.

It bypasses member authentication because Stripe has no member cookie, and instead requires a verified `stripe-signature` header. The controller passes `req.rawBody` to the provider. If raw bytes are missing, its fallback parsed JSON is rejected by the live adapter.

The source disables Nest's default parser with `bodyParser: false` and captures JSON bytes before parsing:

```ts
app.use(json({
  limit: '100kb',
  verify: (req, _res, buffer) => {
    req.rawBody = buffer;
  },
}));
```

Adapt this to the destination framework's supported raw-body mechanism. Do not stringify a parsed object to reconstruct signed bytes. Stripe's signature check uses the original body, signature header, and destination-specific secret. [Stripe webhook handling](https://docs.stripe.com/webhooks).

Observed adapter verification:

```ts
if (!signature) throw new WebhookNotAuthenticError('Missing signature');
if (!Buffer.isBuffer(payload) && typeof payload !== 'string') {
  throw new WebhookNotAuthenticError('Raw body unavailable');
}
const event = stripe.webhooks.constructEvent(
  payload,
  signature,
  identityWebhookSecret,
);
```

The source maps authenticity errors to HTTP 400 with `Webhook could not be authenticated`. Valid ignored events and successful processing return normal successful responses, typically HTTP 201 with `{ message: 'Ignored' }` or `{ message: 'Processed' }`. Other processing failures propagate; do not acknowledge work that has not been durably accepted.

### Event mappings

| Stripe event | Normalized outcome | Local status |
| --- | --- | --- |
| `identity.verification_session.verified` | `passed` | `passed` |
| `identity.verification_session.requires_input` | `failed` | `failed` |
| `identity.verification_session.processing` | `pending` | `in_progress` |
| `identity.verification_session.canceled` | `pending` | `in_progress` |

These are the application's mappings. Cancellation remains retryable, not a failed identity verdict. The adapter returns `{ sessionId: event.data.object.id, outcome, eventId: event.id }`; unmapped event types return `null`.

**Important nuance:** a newly created Stripe session has `requires_input` status before the person submits anything. For direct retrieval, the source requires `last_error` before calling this a failure. Its webhook mapper treats the `requires_input` event as a failed attempt. The destination should explicitly define retryable-input semantics and inspect the error/current session when needed, rather than interpreting every `requires_input` status as terminal failure.

### Application processing

1. Authenticate and normalize the event.
2. Find the local check using the active stored session ID.
3. If no row matches, log an operational audit entry and acknowledge it as ignored. Do not attach the result to a user supplied only through untrusted request parameters.
4. Ignore pending updates that would reopen a `passed` or `failed` check.
5. Ignore updates that would leave the status unchanged.
6. Insert the unique replay record when an event ID exists. PostgreSQL duplicate-key error `23505` means ignore the duplicate.
7. Conditionally update the check where its ID and previously read status still match.
8. Record audit information including before/after status, outcome, session ID, event ID, provider, and whether the source was `webhook` or `status_check`.

**Porting improvements:** claim the event and update the check in one database transaction, or use a durable inbox/worker. In the source these writes are separate: a failure after claiming an event can cause its retry to be discarded. Include active session ID and attempt/version in the conditional update; comparing status alone cannot protect against a same-status session replacement. Store notification/outbox work durably so a failure after a successful state write does not permanently lose side effects.

The source blocks terminal-to-pending updates but permits `passed` to `failed` and `failed` to `passed`. Duplicate-event protection does not solve delivery order. Define how the destination resolves conflicting late verdicts, preferably with authoritative session retrieval and attempt/version checks. Stripe documents duplicate delivery and lack of event-order guarantees. [Stripe webhook delivery behavior](https://docs.stripe.com/webhooks).

### Webhook throttling exemption

The original webhook controller uses `@SkipThrottle()`. With its installed throttler 6.5.0 and three named IP tiers, this skips only the `default` tier, so its intended exemption is incomplete. If adopting that configuration, explicitly skip every IP tier:

```ts
@SkipThrottle({ 'ip-short': true, default: true, 'ip-long': true })
```

Make custom identity/user limiter exemptions compatible too. Provider signature verification remains required regardless of throttle exemption.

## 7. Server-side status recovery

Source `GET /vetting/checklist` calls `syncIdentity(authenticatedUserId)` before returning the checklist.

It queries Stripe only when the local identity record has a session ID and status is `pending` or `in_progress`:

```ts
const session = await stripe.identity.verificationSessions.retrieve(
  sessionId,
  {},
  { timeout: 5000 },
);

if (session.status === 'verified') return 'passed';
if (session.status === 'requires_input' && session.last_error) return 'failed';
return 'pending';
```

Retrieval errors are logged and return `null`, leaving local status unchanged. Only `passed` and `failed` results are written through the same result-application path, with `eventId = null` and `via = status_check`. Pending/unknown results require no new write.

This is an on-demand fallback, not a scheduled reconciliation worker. Terminal local checks are not queried by it. In the destination, throttle/cache repeated reads and use a reconciliation job if incomplete attempts must recover without the user returning. Configure SDK retry/timeout behavior deliberately; a per-request timeout can be extended in total by SDK retries.

## 8. Frontend behavior

No Stripe.js Identity modal or client secret is needed for this project's hosted-URL approach. The frontend posts to the backend and reads `{ sessionId, verificationUrl }`.

Observed behavior:

- A loading flag disables repeated button clicks while the request is active.
- A successful non-null URL is stored in component state and opened with `window.open(url, '_blank', 'noopener,noreferrer')`.
- A visible fallback anchor uses `target='_blank'` and `rel='noopener noreferrer'` because popup blockers may block a window opened after an asynchronous request.
- The UI says the result is pending and offers “Check the result,” which refreshes the server checklist.
- `passed` displays verified status and a Continue action.
- `failed`/`expired` displays retry instructions.
- “Start again” invokes the backend again and attempts to cancel the previous session.
- The user can continue other onboarding steps while this check remains pending; this does not confer verification or final application approval.
- A `null` URL from the development fake proceeds without opening Stripe, leaving the check for a test webhook or admin decision.

Persisted local status is the source of truth. Returning to the configured app page should request authenticated status again. Do not promise that cancellation always invalidates an older tab: the source cancellation function is best-effort and swallows Stripe errors. More accurate UI copy is “Use the newest attempt; earlier results will not count.”

Keep generic privacy copy accurate: explain Stripe hosts document/selfie collection and what outcome the app retains. Avoid copying absolute claims such as “never shared” from the original UI.

## 9. Cancellation, restart, and application approval

`cancelSession` calls `stripe.identity.verificationSessions.cancel(sessionId)` and catches all failures, logging a warning. Some completed sessions cannot be canceled. Cancellation failure must not crash an intentional administrative reset, but should be observable.

The administrative rerun path cancels the old session before clearing its ID, sets the local check back to `pending`, clears relevant review state, and audits the reset. Events for the old session normally stop matching once that ID is cleared/replaced. Strengthen the concurrent update condition as described above.

An identity pass completes only the identity check. The source's broader approval workflow still depends on other checks and an administrative decision. Its shared transition provider records step history, updates badges and visibility, can revoke broader approval when a passed check is lost, and sends status emails. Adapt those downstream effects to the destination; do not automatically grant unrelated privileges merely because an Identity session passed.

## 10. Development fake and test-mode wiring

The source fake:

- Returns a deterministic `vs_fake_...` session ID derived from the owner ID and `verificationUrl: null`.
- Accepts `{ sessionId, outcome }` JSON, including a raw-buffer JSON body, without a Stripe signature.
- Supports only `passed`, `failed`, and `pending` outcomes.
- Returns `eventId: null`, so it has no vendor-ID deduplication.
- Makes cancellation a no-op and direct status retrieval return `null`.

Use it only in isolated development/test. Test the real signature path separately with Stripe test-mode credentials; a fake-shaped JSON POST is not a real Stripe event.

For local real-webhook testing, adapt the port and route:

```bash
stripe listen \
  --events identity.verification_session.verified,identity.verification_session.requires_input,identity.verification_session.processing,identity.verification_session.canceled \
  --forward-to localhost:5000/vetting/webhooks/identity
```

Set the Identity secret to the listener's reported `whsec_...` for this local listener, not the separately registered dashboard destination's secret. Register the publicly reachable HTTPS endpoint for deployment and subscribe to the four mapped snapshot event types. Keep test/live keys, sessions, and destination secrets consistent. [Stripe webhook setup and local testing](https://docs.stripe.com/webhooks).

## 11. Source files for the implementing agent

| File | Purpose |
| --- | --- |
| `backend/src/common/ports/identity-verification.port.ts` | Provider contract |
| `backend/src/common/adapters/stripe-identity.adapter.ts` | Stripe calls, mappings, signature validation |
| `backend/src/common/adapters/fake-identity-verification.adapter.ts` | Development fake |
| `backend/src/config/stripe.config.ts` | API key, Identity secret, return URL |
| `backend/src/config/env.validation.ts` | Environment validation |
| `backend/src/common/helpers/adapter-fallback.helper.ts` | Fake-adapter policy |
| `backend/src/vetting/vetting.module.ts` | Provider binding |
| `backend/src/vetting/vetting.controller.ts` | Authenticated creation/checklist endpoints |
| `backend/src/vetting/vetting-webhooks.controller.ts` | Public signed callback endpoint |
| `backend/src/vetting/providers/vetting.service/vetting.service.ts` | Start/restart and checklist reconciliation |
| `backend/src/vetting/providers/vetting-webhooks.provider/vetting-webhooks.provider.ts` | Result application, replay checks, reconciliation |
| `backend/src/vetting/providers/vetting-steps.provider/vetting-steps.provider.ts` | Conditional transitions and side effects |
| `backend/src/vetting/providers/step-review.provider/step-review.provider.ts` | Administrative rerun |
| `backend/src/vetting/entities/vetting-step.entity.ts` | Verification/check record |
| `backend/src/vetting/entities/processed-webhook-event.entity.ts` | Durable event deduplication |
| `backend/src/main.ts` | Raw-body capture |
| `web-app/app/_shared/lib/dataAccess/real/vetting.real.ts` | Browser backend API adapter |
| `web-app/app/_shared/lib/hooks/processingHooks/vetting/useStartIdentity.ts` | Creation mutation |
| `web-app/app/_shared/components/sections/auth/register/companion/vettingSteps.tsx` | Hosted launch, status, and restart UI |

## 12. Implementation checklist and acceptance criteria

1. Inspect existing destination auth, database, Stripe setup, and UI conventions; map applicant/check concepts to that project.
2. Implement the provider interface and typed configuration. Keep secrets server-side and use the destination's trusted return path.
3. Add verification/attempt and event-inbox records with ownership and uniqueness constraints.
4. Add authenticated session creation, with per-applicant serialization, creation limits, and idempotency per attempt.
5. Add a raw-body signed webhook endpoint, atomic event application, stale-attempt protection, and durable side effects.
6. Add authenticated status retrieval/reconciliation that never treats vendor outages as failed verification.
7. Add hosted-page launch, popup fallback, pending/failed/passed states, and deliberate resume/restart behavior.
8. Configure test/live Identity destinations and validate with Stripe test mode before deploying.

Verify these behaviors in the destination:

- Unauthenticated or unauthorized users cannot create/read another applicant's verification.
- The created session requests allowed document types, live capture, matching selfie, and the trusted return URL.
- Verified checks cannot be restarted through the ordinary applicant endpoint.
- A missing URL, Stripe timeout, cancellation failure, and database failure do not fabricate a pass.
- Signature checks reject missing headers, altered bytes, parsed-only bodies, and wrong endpoint secrets.
- Genuine unmapped events are acknowledged safely; unknown sessions create an operational signal.
- Duplicate and concurrently delivered events update state and side effects once.
- A failure after claiming an event remains recoverable; a failure after a state write does not lose notifications permanently.
- Late processing events do not reopen terminal checks; conflicting verdicts follow a defined authoritative policy.
- Events from a replaced session never affect a newer attempt, including replacement with the same local status.
- A lost webhook is recovered by server-side retrieval; initial `requires_input` without an error remains pending.
- Redirects, browser claims, and frontend state cannot grant verification.
- Popup-blocked launch has a working fallback, and restart/reload paths are understandable.
- No raw identity payloads, ID images, selfies, hosted URLs, or secrets leak to local storage, logs, or analytics.
- Every intended webhook throttle exemption works with the actual configured guards.
- Identity passing does not bypass unrelated application approval requirements.

These are proposed acceptance checks for the destination, not claims that the original application's tests were run while creating this handoff.
