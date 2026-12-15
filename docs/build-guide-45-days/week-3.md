# Week 3 (days 11–15): discovery, booking requests and quotes

**Goal:** a customer finds a provider, books a package or asks for a custom quote, and the provider answers, all on a test payment. Both sides get live notices.

**Milestone M2 (Friday 1 January, Day 15):** on staging, a customer books a package (held on a test payment), the provider accepts, and a second customer's custom quote ends in Accept and book.

---

## Day 11 (Mon 28 Dec): search, the public site, insurance and certificate expiry

**Read first:** `docs/requirements/03-service-categories-and-packages.md`, `docs/requirements/12-future-phase-ai-assistant.md` (the V1 hooks only), `docs/requirements/requirement-changes.md` item 65 (the badge and the disclaimer), the root `CLAUDE.md` per-event insurance paragraph (when the badge shows; `idAndInsuranceVerified` in `backend/src/provider-profiles/providers/service-cover.provider.ts`; ignore item 7 of `specs/2026-12-01-per-event-insurance`, since overruled), `docs/plans/2026-10-22-provider-search-in-the-database.md`, `specs/2026-10-28-p18-admin-settings-and-reports` (featured providers), `specs/2026-10-26-cookie-consent-analytics`, `specs/2026-12-07-insurance-guide-and-bartender-certificates` (certificate expiry), `docs/plans/2026-10-13-insurance-expiry-notices.md`.

**Build**
- Search API (`GET /providers/search`): city, category, date (working hours and notice; booked hours join on Day 13), guests, price, category answers. One SQL query does every filter and sort. Results come 15 at a time with a cursor (the last sort values plus a fingerprint of the search, so a next page never mixes searches) and a Load More Providers button.
- Who is listed: approved providers with a package switched on, a work location in a Live city, and every searched service insured and its documents approved (`credential_holds`); the account is active (not suspended or deactivated) and has no open `account_takeover` flag (Day 5). A listing hidden by the team (`listing_hidden_at`, Day 29) is also left out once that column exists.
- Payout gate: add `provider_profiles.payout_ready` now and gate on `PayoutAccountsService.isReady()`, which is always true in test payment mode. If the Stripe key is already set for Identity, also set `PAYMENTS_PROVIDER=test` (until day 18 locally, day 19 on staging), or search lists nobody.
- Add the empty rating and featured columns now (`rating_average`, `review_count`, `rating_counts`, `is_featured`, `featured_at`). Sorts today: recommended and price. The rating sort and filter switch on with reviews on Day 16.
- The "ID & Insurance Verified" badge only when the ID check passed and every offered service needing insurance has approved yearly cover today. Under the profile's "What Bachi Checked" list: "Verification isn't a guarantee of the provider's services. See our Terms." (Terms opens `/terms`).
- Featured providers (any admin, with a reason): the "✦ Featured" badge on the search card and page, and featured-first ordering among matching search results (switch on today's `is_featured` column). The admin's Featured control (a Featured card, `POST /admin/providers/:userId/featured` with `featured` and a reason of 10–500 characters, any admin, audited `admin.provider.featured`) goes on the provider account page Day 10 started; Day 26 moves it onto that page's Actions tab with the other account buttons.
- Website: home page, `/search` (filters as URL parameters), `/providers` list. The header, footer and static pages exist since Day 1.
- Website analytics: GA4 and PostHog load only after Accept on the cookie notice (it replaces Day 1's placeholder); Global Privacy Control counts as Decline; signed-in people identified; "Cookie settings" changes the choice. Session replay and ad features stay off.
  - One `track(event, params)` helper (`web-app/app/_shared/lib/analytics/analytics.ts`) sends the key moments to both tools, only after Accept: `sign_up`, `login`, `search`, `booking_requested`, `quote_requested`, `quote_booked`, `provider_application_submitted`. Params are ids, categories, counts and amounts only, never a name, email, phone, address, message or card detail.
  - Wire each call as its flow exists: sign-up, sign-in, search and the provider's Submit (Day 10) today; `booking_requested` on Day 13; `quote_requested` and `quote_booked` on Day 14.
- Section `error.tsx` for providers, a provider's page, search and categories (the app-wide error pages, the offline dialog and the outage screen exist since Day 1).
- Bartender certificate expiry (hourly `credential-expiry` job, also at boot): a bell and an email 30 days before expiry (none while a renewal waits) and on expiry. Holds are refreshed, so the service is hidden from new bookings (New York day, good through the date). The `credential_expired` admin alert for upcoming bookings is wired on Day 13.
- Insurance expiry (hourly `insurance-expiry` job):
  - A policy is expiring soon within its categories' warning days, and expired after its end date. Each state gives the provider one bell and one email, plus the Insurance Expiry card on `/pro/dashboard` with Upload renewal.
  - A provider who has sent a renewal is not warned.
  - Admin Insurance gets Expiring soon and Expired filters with a "Renewal sent" tag. The admin `insurance_ended` alert is written today as an `admin_notifications` row (the admin bell shows it from Day 16).
- The expiry parts that read bookings wait for Day 13 (the `bookings` table comes on Day 12, the first requests on Day 13): the `credential_expired` alert, the admin `insurance_ending` bell and the Ask to Renew list.

**Done when**
- [ ] Every filter and sort sends a query parameter; going back keeps them
- [ ] A provider with a hidden service does not appear for that service
- [ ] Search typed letter by letter on a slow connection keeps every letter and never flashes
- [ ] A featured provider shows the badge and comes first among matching results
- [ ] No analytics request leaves the browser before Accept, or ever with GPC on
- [ ] A bartender certificate inside its last 30 days writes one `notifications` row (source key `credential:<id>:expiring`) and sends one email, and none while a renewal waits (the website bell shows it from Day 15)
- [ ] A policy inside its warning days writes one `notifications` row (source key `insurance-policy:<id>:expiring`) and sends one email, and none once a renewal is sent (the website bell shows it from Day 15)

---

## Day 12 (Tue 29 Dec): pricing, travel, checkout screens, change of email

**Read first:** `specs/2026-10-14-booking-requests-addons-quotes`, `docs/specification.md` sections 4–6, `specs/2026-11-20-add-on-tax-codes` (only the line structure), `specs/2026-10-24-chunk-10-new-features` (item 108), `docs/requirements/requirement-changes.md` items 17 and 75, `specs/2026-10-27-p16-email-and-reviews` (change email).

**Build**
- `travel`: Google Routes driving distance from the nearest base to the event address, cached in `travel_distances`; too far is said before checkout.
- `priceBooking` on the server: service, add-ons, travel, pass-on costs, service fee, commission, tax placeholder (zero until day 20), discount line placeholder. Returns lines and totals.
- `POST /bookings/preview` (signed-in customer, saves nothing, not audited): runs the same checks as a request (live package and add-on versions, working hours and notice, Live city, travel) and returns `priceBooking`'s lines and totals, the event's time zone (from the address) and the current `siteTerms` versions that `/payment` sends back. `/review` and `/payment` show only these server figures. Day 15 adds the bookings switch check.
  - Minimum spend: on per-guest packages with a minimum spend, when the service subtotal is below it, add a `minimum_spend` line "Minimum spend top-up" for the difference. It counts like the service: commission and service fee apply, and it is taxed from Day 20.
- Hourly add-ons: each ticked one has an hours picker (half-hour steps, up to the booking's hours) and one "Use the booking's hours for all hourly add-ons" box, on by default. The hours are kept on the booking (`add_on_hours_invalid` otherwise). Lines read "2 h × $90.00".
- Pass-on costs: at most one per type. Take the one whose area covers the event and is nearest, else that type's default in that city, else none. Each is its own line, with no commission or service fee.
- `bookings` tables: `bookings` with `snapshot`, `booking_lines`, `booking_allocations` (the provider's part; one per booking in V1), `booking_payments`, `booking_state_history`, `booking_events`. `bookings.market_id` is the event address's city, set when the request is made. Each booking gets a `reference` such as `BK-7Q2M9X`: `BK-` plus 6 characters from `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (no 0, O, 1 or I). Both people quote it to support, admin search matches it, and notices and emails print it.
- Statuses (`BookingStatus`): `awaiting_approval`, `pending` (sent, 24 h to answer), `confirmed`, `in_progress`, `service_completed` (the 48-hour window), `completed`, `provider_no_show`, `customer_no_show`, `awaiting_replacement`, `cancelled`. Only awaiting_approval, pending, confirmed and in_progress hold the provider's time. Every move goes through one move table (`MOVES`) that writes `booking_state_history`.
- Why a booking was cancelled is `cancel_reason` (create the whole enum now). Set this week: `declined`, `expired`. Later: `payment_failed` (Day 18, a charge failing on accept), then `customer_withdrew`, `customer_cancelled`, `provider_cancelled`, `abandoned`, `problem_report`, `chargeback_lost` (Day 24), `admin_cancelled`, and `not_approved` (Day 15, held bartending bookings declined or lapsed).
- A `BookingPaymentPort` with a test adapter (hold, capture, release, refund).
- Public reads for checkout: `GET /providers/:slug/busy?from=&to=` (YYYY-MM-DD, at most 62 days; start and end only, never who or where); `GET /packages/:id/add-ons` (the package's priced add-ons, 10 at a time from the server, with a server search once there are more than six); `GET /providers/:slug/travel?lat=&lng=` (trip price and miles plus the pass-on costs a booking there would add; 503 `travel_unavailable`).
- Website checkout, four steps in this order (`CHECKOUT_STEPS` in `web-app/app/_shared/lib/constants/checkout.ts`): `/book/[slug]/details` (date, start time in the address's own time zone, hours, guests, a saved address, booking questions), then `/package` (the package, its add-ons with an hours picker for each hourly one, and the allergy note for services that ask, added on Day 14), then `/review` (the server's price lines; the promo code box comes on Day 20), then `/payment` (the card, real from Day 18; the alcohol block; the two ticks; Send Request). After them comes `/submitted`, which is not a step, plus a not-found page for checkout.
- The details pickers read the event's own clock: past days, the notice period (`too_soon` on the first allowed day), times outside working hours, busy times and lengths under the package minimum are greyed out. An overlap that slips through is still refused under the provider lock (`time_taken`).
- Served states (requirement change 64): the details step takes event addresses only in `SERVICEABLE_REGIONS` (`web-app/app/_shared/lib/constants/checkout.ts`, New York only at launch). An address in any other state shows "We Can't Take Bookings in {State} Yet" ("Bachi is open in New York while tax is set up for other states…", with a "Tell us what you need" link to Help contact) and the step can't go on. The server still refuses any event outside a Live city (`event_outside_city`).
- `/payment`'s ticks: "I agree to the Terms of Service and Privacy Policy, and this booking's details and cancellation policy", sent with the preview's `siteTerms` versions as `siteTermsVersionIds` (409 `terms_changed` if newer ones were published), and the authorized-to-host tick with its wording version (`hostAuthorized`, `hostConfirmationVersionId`). There is no Booking Terms document: it was retired (requirement change 75), and `/booking-terms` redirects to `/terms`.
- Tick-box wordings (requirement change 47): `currentWording` / `assertWording` (`backend/src/legal/helpers/legal-wording.helper.ts`) read the published Authorized to Host and Alcohol Confirmation versions. `POST /bookings` (Day 13) and quote Accept and book (Day 14) must send the version in force (`hostConfirmationVersionId`, and `alcoholConfirmationVersionId` with alcohol): an older one is 409 `wording_changed` ("The {name} wording was updated. Read it again and tick the box."; the screen shows the new words and unticks the box), none published is 503 `wording_unpublished`. The words are frozen in `snapshot.hostConfirmation` / `snapshot.alcohol.confirmation` and in the agreement. The same check guards the provider's `alcoholAcknowledgmentVersionId` on profile saves (Day 8). Migration `AlcoholConfirmationAttorneyWording` publishes the attorney's alcohol wording.
- Change email (`EmailChangeProvider`): `POST /users/me/email-change` (`email`, `currentPassword`; 400 `password_incorrect` counts toward the Day 3 sign-in lock-out; 409 `email_taken`, 400 `email_unchanged`) sends a 6-digit code to the new address (`email_change_tokens`, 10 minutes, 5 tries). `POST /users/me/email-change/confirm` (`email`, `code`) makes the switch and sends `SECURITY_NOTICES.EMAIL_CHANGED` to the old address. Both carry `@BlockDuringTakeoverReview()`. On the website, the Profile Settings tab (`/account`, `/pro/settings`) opens a password dialog, then a code dialog.
- "This wasn't me": the old address gets a 7-day link (`email_change_undos`) to `/undo-email-change` (`POST /users/email-change/undo`). While it is live, nobody can sign up with or move to the old address (`isEmailReserved`), and using a link ends later links, never earlier ones. Using it puts the old address back, every session ended, an `account_takeover` flag opened and the urgent admin bell `email_change_undone`. While the flag is open, `@BlockDuringTakeoverReview()` refuses changes to credentials, profile, cards and payout details; the owner's password reset closes it.

**Done when**
- [ ] The price on the review step equals the server's preview to the cent
- [ ] A package changed during checkout makes the customer start again with date, address and guests kept
- [ ] An address with no driving route shows a clear message, not a spinner
- [ ] "This wasn't me" puts the old email back and signs out every browser

---

## Day 13 (Wed 30 Dec): booking requests and email preferences

**Read first:** `docs/requirements/04-booking-system.md`, `specs/2026-10-26-alcohol-age-rules`, `specs/2026-10-27-provider-terms-before-new-bookings`, `specs/2026-10-27-p16-email-and-reviews` (email preferences).

**Build**
- Create a request: re-check the live package and add-on versions, working hours and notice, insurance on the date, travel; freeze the snapshot; hold the hours under a provider row lock (overlap refused); hold the card (test adapter). In the same transaction, store what the customer agreed to: the rendered booking agreement and its snapshot as a `terms_acceptances` row (`recordBookingAcceptance`, context `checkout`, tied to the Terms of Service), and one `checkout` row per ticked version (`recordSiteTermsAtBooking`: Terms, Privacy, Authorized to Host, and the Alcohol Confirmation when it applies).
- `POST /bookings` takes an Idempotency-Key (a double press returns the same booking) and `expectedTotalCents`: a moved total is 409 `price_changed` with the new `totalCents`, and nothing is held. It needs a verified email and accepted Terms.
- Provider accept (capture) or decline (optional note) within 24 hours (`respond_by`). Unanswered requests expire on their own `booking-expiry` queue: one delayed job per request, plus an hourly sweep (also at start) of `pending` rows past `respond_by`. A `pending` request is cancelled with reason `expired` (Day 15 adds `awaiting_approval` rows to the sweep). Accept, decline and expiry lock and re-read the booking: the first wins, the others get "This request was already answered" or "This request has expired". The `booking-clock` queue comes on day 16.
- Accept first re-checks the provider's required documents for the booked service (`assertDocumentsCurrent`, read live, the bartender certificate from Day 10): one missing, unapproved or past its date answers 409 `credential_required` ("You can't accept this request until our team approves a current <label>. Upload yours in Services."); the request expires on its timer and nobody is charged. Accept then records the provider's agreement (`recordBookingAcceptance`, context `booking_acceptance`, tied to the Provider Terms) before the capture.
- On accept, the provider may lower or remove each pass-on cost line (`reimbursements: [{ lineId, amountCents }]`, never higher, 0 removes). The agreement and the capture use the lowered total.
- Alcohol services: customer 21+, two locked booking questions, the alcohol confirmation, review flag for under-21 guests or a graduation (the `alcohol_review` risk flag, written once the `risk` module lands on Day 18).
- A provider owing a material Terms or Provider Terms version cannot accept a request: `@RequireAcceptedTerms(PROVIDER_BOOKING_TERMS)` answers 403 `TERMS_ACCEPTANCE_REQUIRED` with the pending list. Existing bookings and payouts are never blocked.
- Website: customer `/bookings` and `/bookings/[id]`, `/requests`; provider `/pro/requests` and `/pro/requests/[id]` (Accept and Decline dialogs). Each detail page gets its own `error.tsx` and `not-found.tsx`. The provider's `/pro/jobs` pages come on Day 14.
- Admin: a basic Bookings list (`/bookings`, `GET /admin/bookings`, 10 a page, status and reference search on the server) and booking page (`/bookings/:id`, `GET /admin/bookings/:id`: status, lines, history; Approve / Decline for held bartending bookings come on Day 15). Later days add their buttons here; Day 27 finishes both.
- Search's date filter now also needs a free stretch of at least 2 hours (checkout's shortest booking) inside that day's working hours, in the time zone of the provider's first work location, once their holding bookings (`HOLDING_STATUSES`: awaiting_approval, pending, confirmed, in_progress) are taken out (`roomSql`). Search has no time-of-day filter, only the day.
- Insurance and certificate expiry, the bookings part (Day 11 built the rest): the hourly `credential-expiry` job raises `credential_expired` when the provider still has upcoming awaiting_approval, pending or confirmed bookings of that service after the certificate's date (those bookings carry on untouched); the admin `insurance_ending` bell rings only when bookings fall after the policy's end; Admin Insurance shows the bookings after a policy ends (`GET /admin/insurance/policies/:id/upcoming-bookings`) with Ask to Renew (`POST /admin/insurance/policies/:id/renewal-request`).
- Register the `bookings` account obligation (`BookingRegistrationsProvider`, from `onModuleInit`; Day 6 built the check with no module registered): a booking that is `pending`, `confirmed`, `in_progress`, `service_completed` or `awaiting_replacement` (not `awaiting_approval`) blocks closing an account, one `booking_unfinished` entry per booking ("Booking <reference> isn't finished yet."). Day 17 adds an open change (`booking_changes.status = 'proposed'`) and an open no-show report (`booking_reports.status = 'open'`) to the same query, and Day 24 an `open` or `escalated` problem report (`booking_disputes`).
- Email preferences (`notification_preferences`): Messages, Reminders and Reviews switches, `GET/PUT /users/me/notification-preferences` (customers and providers, audited, blocked during a takeover review), on the Notifications tab of Settings (`/account?tab=notifications`, `/pro/settings?tab=notifications`); `/account/notifications` and `/pro/settings/notifications` only redirect there. `NotificationPreferencesService.allows(user, kind)` lets a notice whose copy names a preference skip its email: it is checked before new-message, reminder and review-request emails; receipts, cancellations, refunds, payouts, disputes and security emails always go, and bells always go.

**Done when**
- [ ] Two customers booking the same hours: the second is refused with a clear reason
- [ ] A request not answered expires on its own and the hold is released
- [ ] Each tab of the bookings list is its own server query with server counts
- [ ] A bartender whose certificate has expired cannot accept a waiting request, and the message names the certificate
- [ ] A provider whose holding bookings fill the searched day, leaving no free 2 hours in their working hours, does not appear for that date; one with a single short booking that day still does
- [ ] A policy ending before a confirmed booking lists that booking with Ask to Renew
- [ ] A changed email switch still shows after a reload
- [ ] A customer with a waiting request cannot deactivate; the refusal names the request

---

## Day 14 (Thu 31 Dec): custom quotes and the provider's jobs pages

**Read first:** `specs/2026-10-11-custom-quote-packages`, `specs/2026-10-14-booking-requests-addons-quotes` (the quote half), `docs/custom quotes/`, `specs/2026-10-26-dietary-notes-retention`, `specs/2026-10-15-markets-and-work-locations` (the warning before a city changes).

**Build**
- `custom-quotes`: a request always starts from a package; the customer edits its public questions, "What's included" (kept, not taken, short added lines), add-ons, exact guests and hours, preferred pricing type, a saved address, a fixed or range budget and one "special requests" note. Drafts saved.
- The provider answers with their version, a price (flat, hourly or per guest; add-on prices for this quote only), food supply for Chef, how long the offer is valid (1, 3 or 7 days, default 3) and the Provider Terms tick. Sending or re-confirming an offer carries the same `PROVIDER_BOOKING_TERMS` guard as accept.
- Quote statuses: `requested`, `offered`, `changes_requested`, `renewal_requested`, `accepted`, `declined`. The customer can Request changes (a new revision with a note, `/quotes/[id]/changes`), Request renewed offer (an expired offer is refused `offer_expired`) or Decline. The provider can decline a request too (`POST /provider/quotes/:id/decline`, a reason up to 1,000 characters, `expectedRevision`); the quote becomes `declined`. A customer may withdraw a request no offer has answered yet without a reason. Every action writes a `custom_quote_events` row and its notice in the same transaction, and emails whoever must act next.
- Accept and book: confirms at once (charge), refused if the time is taken or the package was taken off sale (`source_package_unlisted`). If the provider owes newer terms, the customer gets 409 `provider_terms_outdated` and the provider is asked to re-confirm.
- Routes: customer under `/customer/quotes` (list, `counts`, `:id`, `revisions`, `renewal`, `accept`, `decline`; `promo-check` and the accept's `promoCode` come on Day 20 with promo codes); provider under `/provider/quotes` (list, `counts`, `:id`, `offers`, `offers/:offerId/reconfirm`, `decline`); drafts at `/customer/quote-drafts` and `/provider/quotes/:id/offer-draft`.
- Allergy and dietary notes (`dietary_notes`) in their own box on checkout's package step and the quote request's package step, only for services with "Asks about allergies and diets"; visible to the customer and admins until it is deleted, and to the provider only while the booking is pending, confirmed or in progress, or, for a quote request, while the quote is open (`dietaryViewFor`). Checkout sends `dietaryNote` with `POST /bookings` only, never the preview; the quote form sends it on submit and every change, never in saved drafts.
- Website: customer `/quotes`, `/quotes/new`, `/quotes/[id]`, `/quotes/[id]/changes`; provider `/pro/quotes`, `/pro/quotes/[id]`.
- Website: provider `/pro/jobs` and `/pro/jobs/[id]` (the confirmed booking's page), each detail page with its own `error.tsx` and `not-found.tsx`. Day 16 adds Enter PIN and Service Complete to the job page, and Day 17 adds "{name} Wasn't There" and Add to Booking.
- Admin Markets: before a city's status changes, `GET /admin/markets/:id/activity` lists its unfinished bookings and open quotes, and the edit screen warns with them.

**Done when**
- [ ] A quote accepted after the package is archived is refused with the reason
- [ ] No customer counteroffer button exists anywhere
- [ ] The booking made from a quote shows the quote's price and lines exactly
- [ ] An offer past its valid days cannot be booked and offers Request renewed offer
- [ ] Allergy notes show to the customer and admins, to the quoted provider while the quote is open, and to the booked provider only while the booking is under way; never to any other provider
- [ ] Changing a city's status first lists its unfinished bookings and open quotes

---

## Day 15 (Fri 1 Jan): notices, live updates, booking emails, bookings switch, held bartending bookings

**Read first:** `docs/requirements/07-messaging-and-notifications.md`, `docs/plans/2026-10-07-dashboard-notifications.md`, `specs/2026-11-03-bookings-switch`, `specs/2026-10-26-alcohol-age-rules` (hold for approval).

**Build**
- Notices UI (the `notifications` table and `NotificationsService` exist since day 6): a bell in the website header with the latest notices, the unread count and Mark All as Read (`GET /notifications` with a cursor, 10 at a time; `GET /notifications/unread-count`; `POST /notifications/read`; `POST /notifications/read-all`). Its "Read All Notifications" opens a side drawer with the whole list, 10 at a time with Load More. There is no separate notices page.
- `realtime`: Socket.IO gateway with token sign-in, rooms per user, `RedisRealtimeBus` so several API servers share events; the bell updates live.
  - The handshake reads the account from the database (`SocketIdentityProvider`): it refuses a suspended or deactivated account, an ended session, a token whose role doesn't match the `auth.as` it asked for (`admin` or member), and an admin without two-step sign-in set up (the same rule as `AdminGuard`'s `two_factor_setup_required`), so no admin event reaches an admin who can only reach the setup screen.
- Booking emails: the provider on a new request (with the answer-by time), the customer on decline, both sides on expiry. Accepting is a bell only: the customer's email on accept is the receipt (day 19). The held-bartending emails come with that feature later today. Event reminders come on Day 26. Every notice and email names times with the time zone and dates with the year.
- Customer and provider dashboards (`/dashboard`, `/pro/dashboard`) with real counts and money figures (`GET /bookings/summary`, `GET /provider/bookings/summary`).
  - Each gets an activity panel with the newest 8 notices and three chips: All, To Do (notices with tone `action`) and Updates (everything else). Each chip is its own server read, `GET /notifications?filter=all|todo|updates&limit=8`, which also returns every chip's count. Each entry links to its screen, and the panel refreshes every minute.
- The customer bookings switch (`bookings.open`, read fresh from the table, never the 30-second settings cache). While off, `POST /bookings/preview`, `POST /bookings`, `POST /customer/quotes` (a new quote request) and `POST /customer/quotes/:id/accept` (Accept and book) answer 409 `bookings_closed` with the admin's message. The provider's Accept of a waiting request is refused too (409 `bookings_closed`, a fixed "accepting is paused" message), so nobody is charged during a pause; Decline still works and requests expire as usual. Public `GET /platform/bookings` gives `{ open, title, message }`.
- Admin: the Customer bookings card on Fees & limits (switch, title, message; elevated only, saved as a new settings version), so the switch can be flipped today. Day 29 only checks it with the other cards.
- Website while bookings are off: a banner with the team's title and message under the top bar of every page; every booking button (Request a Booking, Request This Package, Request a Custom Quote, Accept and Book) stays in place but opens the message; the provider's Accept Booking is greyed out with the reason.
- Hold bartending bookings for approval (setting `alcohol.holdForApproval`; its Bartending card on Fees & limits is added today, and Day 29 only checks it with the other cards): the request is `awaiting_approval`, card and time held, hidden from the provider entirely; the customer and every admin are emailed. Approve (`POST /admin/bookings/:id/approve`) makes a package request `pending` with a fresh 24 hours and tells the provider (a held quote booking is charged and confirmed instead). Decline (`…/decline`, a reason) or no decision by the deadline (24 h, but no later than 24 h before the start and at least 1 h away) cancels it `not_approved` and releases the hold.
  - The `booking-expiry` sweep (Day 13) also takes `awaiting_approval` rows past `respond_by`: each is cancelled `not_approved` through `BookingApprovalProvider.lapseIfDue`, which rings the `approval_lapsed` admin alert.
  - Quotes (Day 14): with the setting on, Accept and book on an alcohol service only holds the card and makes the booking `awaiting_approval`; the provider gets "Offer Accepted — On Hold for Bachi's Approval". Approve then charges and confirms it; Decline or lapse cancels it `not_approved`.
  - The waiting-for-approval and not-approved emails for held bartending bookings, with Day 15's booking emails.
  - Approve and Decline on the admin booking page.
- Deploy and demo M2.

**Done when**
- [ ] The provider's bell rings within a second of a new request, without a refresh
- [ ] A notice list with a long notice shows every word
- [ ] "Yesterday" means the calendar day before on the viewer's clock
- [ ] With bookings switched off, a waiting request can be declined but not accepted
- [ ] With "Hold bartending bookings for approval" on, a bartender request stays hidden from the provider until an admin approves it; no decision by its deadline cancels it `not_approved` and releases the card hold

**If behind:** the M2 walk-through comes first. The dashboards' activity panels are finished first thing on Day 16, before its own work.
