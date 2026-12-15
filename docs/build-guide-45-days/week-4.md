# Week 4 (days 16–20): booking day and real payments

**Goal:** a booking runs from arrival to completion with every change and no-show path, and real Stripe test-mode money moves: cards held and charged, providers onboarded to Connect, receipts sent, promo codes and sales tax applied.

**Milestone M3 (Friday 8 January, Day 20):** on staging with Stripe test keys, Stripe Tax active and a New York registration in the test account, a customer books a Chef "Food included" package at a New York City address with a saved card and a promo code, the provider accepts (charged), enters the PIN and completes, and the customer receives a receipt showing sales tax. Every other service uses General Services (`txcd_20030000`, not taxed in New York), so a non-Chef booking correctly shows no tax.

---

## Day 16 (Mon 4 Jan): the booking day, the admin bell, reviews

**Read first:** `specs/2026-10-15-booking-day-and-changes` (arrival, completion, window), `specs/2026-11-30-completed-without-pin`, `docs/specification.md` section 5, `specs/2026-10-28-admin-notifications` (the bell), `specs/2026-10-27-p16-email-and-reviews` (reviews), `docs/requirements/08-reviews-and-ratings.md`.

**Build**
- Create `payout_holds` (kind, booking or provider, reason, `provider_note`, released by and at; kinds added later) and `booking_refunds` (kind, status `pending | refunded | failed`, breakdown) now. Today writes rows: a `no_pin` hold and an owed `abandoned` refund, paid at once through the booking payment port's `refund` (the test adapter until Day 18, Stripe after). The owed `provider_no_show` refund is written when an admin confirms a provider no-show (Day 23). Day 21 adds the retrying job for refunds that fail; Day 22 adds the other hold kinds and their effect on payouts.
- Arrival PIN: 4 digits, customer-only, opens 1 hour before the start until the booked end, records arrival and lateness, 5 tries then locked for an admin; reminder to both 15 minutes after the start if not entered.
- Admin PIN routes (backend today; on Day 27 the admin booking page shows them as Needs-attention cards on the Overview tab: Allow 5 More Tries while the PIN is locked, Confirm Arrival while an arrival is missing, also in the header and on the Actions tab), each with a reason, audited in its transaction and written to `booking_activity`:
  - `POST /admin/bookings/:id/pin-tries`: 5 more tries after a lock.
  - `POST /admin/bookings/:id/arrival` (optional `arrivedAt` with its time zone, from 1 hour before the start up to now, else 400 `arrival_time_invalid`): a `confirmed` booking moves to `in_progress`; a completed one marked arrival missing gets the arrival and loses the mark; anything else is 409 `arrival_not_needed`.
- Website: the customer booking page `/bookings/[id]` shows the arrival PIN card (4 digits, slid open to read, saying the provider can enter it from 1 hour before the start, stamped with the time once entered); the provider job page `/pro/jobs/[id]` gets Enter PIN (tries left, locked state) and Service Complete.
- Mark complete: never before the start; starts the 48-hour window from the later of the complete time and the booked end.
- Auto-complete 12 hours after the end; without a PIN the provider must mark complete within 48 hours of the end or the booking is abandoned and fully refunded (an owed `abandoned` refund); reminders at the end, 24 h and 2 h before that deadline.
- Completed without PIN: flags the booking, alerts admins (`completed_without_pin`, through Day 2's `notify`), tells the customer by bell, email and the booking page that they can report a problem until the window closes (`?problem=1`; the link opens the Report a Problem window once Day 24 builds it, until then just the booking page), and writes a `no_pin` hold. An elevated admin's Clear Flag (`POST /admin/bookings/:id/no-pin/clear`, with a note, audited) releases it.
- Customer "Confirm It Went Well" once during the 48-hour window: it records the time only, the window still runs to its end. A reminder to the customer 12 hours before the window closes; Completed when it closes.
- All timers on the `booking-clock` queue plus a sweep; a test-only `POST /dev/bookings/:id/skip` for development (kept off on staging).
- One history per booking (`booking_activity`), shown on both booking pages.
- `admin-notifications` UI. The tables and `AdminNotificationsService.notify` / `notifySafely` exist since Day 2. Build:
  - the admin bell (latest 10, next 10 on scroll);
  - `/notifications` (Needs action and Updates, Load More, mark read per admin);
  - live delivery over Socket.IO (`admin-notification:new`).
- Cover every kind in `backend/src/admin-notifications/admin-notification-kinds.ts` (57 today), each with its section, audience (all or elevated) and urgent flag from that file.
- `reviews`: one per completed booking, stars + 10–800 characters, never edited; fills the rating columns added on Day 11 and switches on search's rating sort and filter; admin remove for a rule with a note, and restore (the admin Reviews screen comes on Day 20). A review of 2 stars or fewer rings the admin bell (`low_review`); from Day 24 a review posted during an open problem also rings `review_during_problem`. The review request notice on completion. Website: `/bookings/[id]/review`, `/pro/reviews`. The public list on the provider's page is below.
- Reviews: the public list under the rating on `/providers/[slug]` (`GET /providers/:slug/reviews`, removed reviews left out, 10 at a time with Load More).

**Done when**
- [ ] The PIN box opens exactly 1 hour before the start, in the event's time zone
- [ ] A booking whose timer job is deleted still completes through the sweep
- [ ] Completing without the PIN shows the flag on both booking pages and writes one `no_pin` hold; `POST /admin/bookings/:id/no-pin/clear` with a note releases it and writes an audit row (the Clear Flag button joins the admin booking page's Overview Needs-attention cards on Day 27, elevated admins only)
- [ ] After 5 wrong PINs the box locks; the admin's 5 more tries open it again, and an admin-confirmed arrival moves the booking to In progress
- [ ] An urgent kind that already exists (Google checks failing from Day 7: make Google's address check refuse requests) rings every admin's bell live, without a refresh, and the admin email goes out; the safety report's urgent bell is checked on Day 24
- [ ] A review needs 10 to 800 characters, and a completed booking takes only one
- [ ] An admin who hasn't set up two-step sign-in gets no live bell events (the socket is refused)

---

## Day 17 (Tue 5 Jan): changes, no-shows and the launch offer

**Read first:** `specs/2026-10-15-booking-day-and-changes` (changes, no-shows), `docs/requirements/04-booking-system.md`, `specs/2026-10-28-launch-offer`, `specs/2026-11-30-launch-offer-city-launch-days`.

**Build**
- Change orders (guests, time, venue, add-ons) priced from the booking's frozen rates, the other side approves, price difference shown first. An accepted address change also updates `bookings.market_id`.
- One open change at a time (409 `change_open`). A times change may move or shorten the booking but never lengthen it (409 `extra_time_from_provider`: "To stay longer, ask your provider"). A new length re-prices per-hour add-ons on every package, and the package price itself only on hourly packages.
- A change to the booking's times (times, extra time, and Day 18's reschedule) must leave both sides free, checked after the provider's calendar is locked (`assertBothFree` in `time-change.pricing.ts`): the provider's other holding bookings (`HOLDING_STATUSES`: awaiting_approval, pending, confirmed, in_progress) give 409 `time_taken`, the customer's own give 409 `customer_time_taken` ("This runs into another booking the customer has at that time. Choose another time.").
- Every change has an answer deadline (`booking_changes.respond_by`): the booking's start, or the booked end once the start has passed or the booking is in progress; an unexpected cost by the 48-hour window's close; a reschedule (Day 18) 24 hours after it is sent, never past the start. A `change-expiry` job on the `booking-clock` queue (one delayed job per change, plus the hourly sweep of `proposed` changes past `respond_by`) lapses an unanswered change: nothing is charged, the proposer gets `change_expired_customer` / `change_expired_provider` (`reschedule_expired` for a reschedule), written to `booking_activity`. Open changes also lapse when the window closes and, from Day 21, when the provider cancels.
- The bookings account obligation (Day 13) now also counts an open change (`booking_changes.status = 'proposed'`) and an open no-show report (`booking_reports.status = 'open'`) in the same query.
- On accept, a price rise is charged to the card at once (a decline → `awaiting_payment`, below) and a drop is refunded at once; a drop refund that fails is written as an owed `change` row in `booking_refunds`, which Day 21's job retries.
- Extra time: the provider names the price, the customer accepts before it is worked.
- Clock-change nights (times changes and extra time): a new finish is a real moment in the event's time zone, on the booked day, or the next day when it is at or before the start on the clock. A finish the clocks repeat needs `endOccurrence` (1 = the first, 2 = an hour later; 400 `finish_is_ambiguous` without it); one the clocks skip is refused (400 `finish_does_not_exist`). The pickers grey out skipped times and ask which repeated time is meant. Change lines name both zones when they differ ("Extra time 12:30 AM EDT → 2:30 AM EST").
- Busy times around one booking, for its pickers: `GET /bookings/:id/busy?from=&to=` (customer) and `GET /provider/bookings/:id/busy?from=&to=` (provider) (`BookingBusyController`, `BookingBusyProvider`; YYYY-MM-DD, at most 62 days). Each returns the times this booking's provider or customer is booked elsewhere (holding statuses), each with `who` (`provider`, `customer` or `both`) and nothing about what or where; the booking itself is left out. Today the provider's Extra time window greys them out; Day 18's Ask for a New Date window reuses the route. The change routes still refuse an overlap on the server.
- Add to Booking (provider), only until the booked end or until the job is marked complete:
  - Extra charge: counts as service, so commission, the service fee and sales tax apply; no cap, no receipt.
  - Unexpected cost: no commission, no service fee, untaxed; a receipt photo above Fees & limits › "Receipt needed above" (`receiptRequiredAboveCents`, default $25). All unexpected costs on a booking, waiting ones included, add up to at most "Unexpected costs limit" (`onDayCostCapPercent`) of the package and add-ons, else 422 `expense_cap`. The code default stays 25% (`DEFAULT_SETTINGS`), but the 12.02 launch Terms §21 say 15%. Ask the owner today and write the answer in `docs/requirements/requirement-changes.md`; don't change the code default. On staging, save the agreed value as a new settings version through the elevated `PUT /admin/settings` (the route Day 15's Customer bookings card saves through; body `{ expectedVersion, values, note }` with the whole current set and only `costs.onDayCostCapPercent` changed). Day 29's Pass-on costs card then shows that value.
  - Chef "Groceries": offered only on "Food included" bookings and taxed with the food; elsewhere 422 `groceries_not_allowed`.
- A declined card on an accepted change: the change is `awaiting_payment`, the customer can pay with another card from the booking page for 48 hours, then it is cancelled. Meanwhile extra charges and unexpected costs can still be added; while a change that sets the booking (guests, times, address, add-ons, extra time, new date) waits for payment, another such change is refused with 409 `change_waiting_payment`. A waiting extra charge or cost blocks nothing. The real card part works once Day 18 is done; unpaid-work reports come on Day 25.
- No-show reports: customer from 30 minutes after the start without an arrival, provider from the start; an open report stops the PIN, completion and changes on both sides. An admin decides them on Day 23 (`POST /admin/bookings/:id/reports/:reportId/decide`); the report stays open until then.
- Website: windows on the customer booking page `/bookings/[id]` for Request a Change (`?change=change`), Confirm It Went Well (`?confirm=1`) and "{name} Didn't Come"; `/bookings/[id]/change` (→ `?change=change|reschedule`) and `/confirm` (→ `?confirm=1`) only redirect old links to those windows (`/issue` redirects to `?problem=1` and comes with Day 24's Report a Problem window). `/bookings/[id]/edit` is not built in V1: the repo's page is a switched-off mockup with no backend route; a customer withdraws a waiting request and sends a new one. Provider job page: "{name} Wasn't There", Add to Booking (Extra time, Extra charge, Unexpected cost with receipt upload).
- Launch Offer:
  - 25 commission-free spots per launch city.
  - A provider wins a spot when their first paid booking in that city completes within 60 days of that city's own launch day. A city with no launch day has no spots.
  - The prize is 3 completed bookings in total at 0% (the winning one included) within 90 days of winning, then the normal rate. These four numbers are shared settings on the page (elevated Change).
  - Actions: Set Launch Day, Add City (never a hidden city), Remove (only while no spot is won), Correct, Deactivate (elevated).
  - Starting data: the shared settings 60 days to win, 25 spots per city, 3 free bookings, 90 days; `launch_offer_markets` holds New York City and the Hamptons, each with `launches_on` null, so no spot can be won until an elevated admin sets a launch day. Palm Beach is not in the offer (Florida stays off at launch, Harrison 4 Dec 2026).
  - Refusals: Add City on a hidden city 409 `launch_city_hidden`, on a city already in the offer 409 `launch_city_in_offer`; Remove on a city with a won spot 409 `launch_city_has_spots`.

**Done when**
- [ ] A change accepted moves the price by exactly the difference shown
- [ ] A change nobody answers lapses at its deadline (also through the sweep when its timer job is deleted), the proposer is told, and a new change can then be sent
- [ ] An open no-show report hides PIN, complete and add buttons on both sides with the waiting message
- [ ] A 1:30 AM finish on the night clocks go back asks which 1:30
- [ ] An unexpected cost above $25 without a receipt is refused, and one past the limit gets the `expense_cap` message
- [ ] A launch-offer win shows the bell and email and sets the booking's commission to 0 at completion; the 4th booking pays the normal rate

---

## Day 18 (Wed 6 Jan): Stripe cards, reschedules, risk flags

**Read first:** `specs/2026-10-19-stripe-payments`, `docs/plans/2026-10-19-p10-stripe-payments.md`, `docs/stripe/`, `docs/requirements/requirement-changes.md` item 25, `specs/2026-10-19-stripe-payments` (the card risk checks), `specs/2026-10-15-booking-day-and-changes` (reschedules).

**Build**
- `payments`: Stripe customers and saved cards (SetupIntent + Elements): `GET|POST /payments/cards`, `POST /payments/cards/setup`, `PATCH /payments/cards/:paymentMethodId/default`, `DELETE /payments/cards/:paymentMethodId` (409 `card_in_use` while it holds an authorized booking payment). Today's screen is checkout's card step (`/book/[slug]/payment`: add a card, choose one); the customer's Settings › Payment tab over the same routes comes on Day 19.
- A request holds the chosen card (manual-capture PaymentIntent, bank confirmation on screen); acceptance captures once; decline or expiry cancels the hold; a quote's Accept and book holds and charges at once.
- Statement descriptor: every PaymentIntent sets `statement_descriptor_suffix: 'BOOKING'`; the full name customers see is `STRIPE_STATEMENT_DESCRIPTOR` (default `BACHI* BOOKING`; Stripe allows 5–22 Latin characters). Public `GET /platform/payments` returns `{ mode, publishableKey, statementDescriptor }`; checkout's card step and the quote's Accept and book card choice say what the statement will show (Day 19's receipt says it too).
- A charge that fails on accept waits for a new card until 24 hours before the start (`/bookings/:id/payment`), otherwise the booking is cancelled with nobody charged.
- `payment-holds` queue sweep (hourly and at start, safe to run twice): releases every hold older than 30 minutes whose booking was never written, and every hold still open on a cancelled booking.
- Webhooks reuse Day 9's Stripe client, signature check and `stripe_webhook_events` once-only claim, and the controller carries `@SkipAllThrottles()` (payments, accounts and connect share it). Each endpoint has its own secret: `POST /webhooks/stripe/payments` (`STRIPE_WEBHOOK_SECRET`) now, for `payment_intent.*`, `charge.refunded`, `setup_intent.succeeded`, `payment_method.detached` (later `transfer.*` and `charge.dispute.*`); a capture or a lapsed hold that Bachi didn't make updates `booking_payments` (status, `capture_before`), and `charge.refunded` raises `booking_payments.refunded_cents` (it only grows). Turning a dashboard capture or refund into a receipt line and an admin alert comes on Day 19. `/webhooks/stripe/accounts` comes on Day 19 and `/webhooks/stripe/connect` on Day 23.
- Payments run on Stripe when `STRIPE_SECRET_KEY` is set and `PAYMENTS_PROVIDER` is not `test`. The same switch makes payout readiness real: `PayoutAccountsService.isReady()` then reads `provider_profiles.payout_ready`, and search and booking refuse every provider that isn't ready (409 `provider_payouts_not_ready`).
  - Locally, today: remove `PAYMENTS_PROVIDER=test` from `.env.development` and set `payout_ready` to true by hand on the local test provider's row, so today's card checks run on real Stripe test cards. Day 19 replaces that hand-set value with a real onboarding.
  - Staging keeps `PAYMENTS_PROVIDER=test` until Day 19, once payout accounts exist.
- Reschedule (24 hours to answer), never resetting the cancellation clock; the new date uses Day 17's clock-change handling (repeated and skipped times) and Day 17's busy-times route.
- Website: the Ask for a New Date window (`/bookings/[id]?change=reschedule`) and the provider's answer.
- `risk` (`risk_flags`; flags only, never a block; thresholds in Fees & limits' risk group). After a booking request commits, `RiskChecksService.afterRequest` (never blocks or throws) raises at most one `risk_flags` row per booking and kind: a new account (under 24 hours) sending $1,000 or more (`new_account_large`), 5 or more requests within 60 minutes (`request_burst`), a customer on the same network and browser the provider signs in from (`self_booking`: the request's IP and user agent match a provider sign-in in the last 30 days), and `alcohol_review`. After a quote's Accept and book, `afterQuoteBooking` raises only `alcohol_review`. On cards (`CardRiskService`, recording into `card_attempts` and `card_fingerprints` from Day 18's card flows): 3 declines within 30 minutes (`card_failures`) and one card on several accounts (`shared_card`), one open flag per account and kind. `alcohol_review` rings the admin kind `alcohol_review`, every other flag `suspicious_activity`; the Risk flags screen (dismiss, warn, actioned) comes on Day 26.

**Done when**
- [ ] Stripe's 3-D Secure test card completes the bank step on screen
- [ ] A declined card on accept sends the customer to the new-card page and the provider sees the wait
- [ ] Replaying a webhook does nothing the second time
- [ ] Locally, with `PAYMENTS_PROVIDER` unset, a request holds a real test card and the provider's accept captures it once
- [ ] Three declined cards within 30 minutes raise one `card_failures` flag and an admin alert

---

## Day 19 (Thu 7 Jan): payout accounts, receipts, provider promo codes

**Read first:** `specs/2026-10-19-p11-booking-receipts`, `specs/2026-11-24-provider-tax-info-1099k`, `specs/2026-12-10-manual-provider-payouts` (account settings only), `docs/operations/stripe-1099k-setup.md`, `docs/plans/2026-10-16-provider-promo-codes.md`.

**Build**
- Provider payout account: Stripe Accounts v2 recipient, hosted onboarding from Settings › Payment or the checklist, the 1099-K tax step, payouts set to manual at creation, `tax_status` mirrored. Account updates arrive on `POST /webhooks/stripe/accounts` (v2 events, `STRIPE_ACCOUNTS_WEBHOOK_SECRET`). A provider is bookable only once the account is ready; payouts also wait for tax `verified`. The provider gets a bell when tax details are needed ("Add Your Tax Details") or Stripe can't verify them (`TAX_BELLS` in `payments/constants/payout-notices.constants.ts`). Locally, put the test provider's `payout_ready` back to false and onboard it through Stripe; on staging, remove `PAYMENTS_PROVIDER=test` once this works.
- Disconnect payouts (`POST /provider/payouts/disconnect`, Settings › Payment, with a confirm window, audited): 409 `payout_account_in_use` with the reason. Today it checks only bookings: refused while one is `pending`, `confirmed`, `in_progress`, `service_completed` or `awaiting_replacement`. The money checks join once their tables exist: money owed (unpaid ledger rows) and a payout scheduled, sent, or failed and not resent with Day 22's ledger, money in the Stripe balance with Day 23's bank payouts; each money check is waived when Stripe rejected or no longer has the account.
- Receipts: every charge and refund is a `booking_money_entries` row in the same transaction; one receipt per booking kept up to date on the booking page, as a PDF, emailed on every charge or refund by a queued job, listed in Payment History; "Paid with" names every card used, and the page, email and PDF say what the statement shows (Day 18's `statementDescriptor`). Every receipt (page, email, PDF, admin) carries `COLLECTION_AGENT_NOTE`: "Payment to Bachi as the Provider's collection agent is payment to the Provider." Admins resend the receipt email from the booking (`POST /admin/bookings/:id/receipt/send`, audited).
- Money made in Stripe's dashboard (Day 18's webhook): a capture there now writes its first charge receipt line. `charge.refunded` queues a `refund-check` job on the `booking-receipts` queue (2 minutes later, with the payment's reference and Stripe's running refunded total; `StripeRefundCheckProvider`). A refund larger than the ones Bachi recorded on that payment is added as an `outside` money entry (`tip` on a tip's charge) and rings the admin alert `outside_refund`. A refund on a change, tip or replacement payment is found through its `booking_money_entries` charge line.
- Card fees: the `booking-receipts` queue (a `flush` job per booking after each charge or refund, plus a 15-minute sweep) also reads Stripe's processing fee for each card charge into `booking_money_entries.processing_fee_cents` (`ProcessingFeesProvider`). The fee settles shortly after the charge, so it looks back 30 days and leaves the column null until Stripe has it; test payments have no fee. The append-only trigger on `booking_money_entries` lets only `emailed_at` and `processing_fee_cents` be filled in once after insert. Day 22's card fee and Day 28's Revenue and Payments summary read this column.
- Website: provider Settings › Payment tab (`/pro/settings?tab=payment`: payout account status, Set Up or Continue with Stripe, the Tax details line with Add Tax Details, Disconnect), plus a Tax details card on `/pro/dashboard` (`taxDetailsCard.tsx`) while a ready account's pay waits on tax details; customer Settings › Payment tab (`/account?tab=payment`: saved cards, add, remove, default, over Day 18's card routes); `/payments` Payment History (charges and refunds, Load More); the receipt panel on the booking page. `/pro/settings/payout` and `/account/payment` only redirect old links to those tabs.
- `promos`, provider codes (`/pro/promo-codes`): percent or amount, required start and expiry dates on New York's calendar, minimum, total and per-customer limits; only on packages with "Accept my promo codes" on; the provider pays (a negative `discount` line that lowers commission and the service fee); capped by Fees & limits (default 50%). Used on accept. Providers also edit a code (`PUT /provider/promo-codes/:id`), switch it on or off (`PATCH …/:id/active`) and delete it (`DELETE …/:id`): a code never used is deleted, a used one is archived and listed under "Removed"; each is audited (`promo_code.updated|state_changed|removed`). Codes are matched without regard to capitals; when a provider's code and a Bachi code (Day 20) have the same letters, the provider's own code is used.

**Done when**
- [ ] An unfinished Stripe onboarding keeps the provider out of search
- [ ] A receipt PDF, the email and the booking page show the same lines and total
- [ ] A booking whose change was paid on a second card shows both cards under "Paid with" on the page, the email and the PDF

---

## Day 20 (Fri 8 Jan): Bachi codes, first-booking discount and sales tax

**Read first:** `docs/plans/2026-10-16-provider-promo-codes.md`, `specs/2026-10-26-bachi10-first-booking-code`, `specs/2026-11-17-stripe-sales-tax`, `specs/2026-11-23-chef-food-supply-tax`, `specs/2026-10-30-first-booking-discount`.

**Build**
- Bachi codes (backend today: `GET` and elevated `POST /admin/bachi-promo-codes`; the screen comes on Day 25; no edit: switch off or back on with a reason, or make a new one): chosen or all services and cities, largest discount, first booking only, Apply automatically. Bachi pays: the provider's pay and commission stay on the full price, the service fee is on the discounted price. They work on every package, the 50% cap does not apply, and at least $1.00 of the service is always left to charge. Used only when the job completes.
- Both kinds: one code per booking, never on later changes; held at request; given back if declined or expired, or if a confirmed booking is cancelled (either side, any tier), abandoned, a no-show or fully refunded; a partial refund keeps it.
- `seed:promos`: BACHI10 (kept, switched off) and FIRST10 (the automatic code: 10%, at most $75, from $250, until 31 Mar 2027). Applying it automatically comes later today.
- `tax`: Stripe Tax custom integration from the event address; tax codes (Chef food included `txcd_40060003`, everything else `txcd_20030000`); `snapshot.tax`; a `booking_tax_transactions` row (kind `sale`) for every charge and every change that only adds lines at the same address (tax on the added lines alone), each keeping its per-line breakdown (line, code, amount, tax) from the start, sent by the `tax-records` queue: 4 tries, then the row is `failed` and admins are emailed. Reversals (`reversal`, `nontaxable_kept`) for refunds, price drops and endings come later today. The admin routes over these rows come on Day 27 with the Sales tax panel.
- Taxed at the booking's code: service, minimum-spend top-up, add-ons, travel, and the service fee while "service fee taxable" is on. Untaxed: pass-on costs (Chef "Groceries" on "Food included" bookings excepted, Day 17). Tips are never taxed.
- Switching on is refused until Stripe Tax is `active`, New York is registered and every live service has a code; while on, a city in an unregistered state can't go Live (`tax_state_not_registered`). If Stripe Tax fails, or a taxable line comes back `not_collecting` on a taxed booking, the request is refused (`tax_unavailable`): never booked at $0 tax.
- Receipts show sales tax before the tip.
- From today, saving a category's `tax_code` or `groceries_tax_code` (Day 7's category settings, on create and edit) is first checked with Stripe (`assertTaxCodeKnown`, `backend/src/tax/helpers/tax-errors.helper.ts`): a code Stripe doesn't have is 400 `tax_code_unknown` ("Stripe has no tax code …"), Stripe not answering is 503 `tax_code_check_unavailable`, and nothing is saved.
- Website: code box at checkout and Accept and book (`POST /customer/quotes/:id/promo-check`, `promoCode` on accept). Admin: Fees & limits › Sales tax. The admin Bachi codes screen comes on Day 25; until then the seeded codes work.
- Tax on endings and refunds (Day 20's tax rows; used from Day 21), per `specs/2026-11-17-stripe-sales-tax`'s reversal table:
  - Customer cancel at any tier: full reversal, then a `nontaxable_kept` record (`txcd_00000000`) of what Bachi keeps.
  - Any later refund on a customer-cancelled booking (an admin's Refund More from Day 23, a refund made in Stripe's dashboard, a lost bank dispute from Day 24, an ending refund such as a problem report) lowers what Bachi kept: a flat reversal of the `nontaxable_kept` record (`BookingTaxRefundsProvider.lowerKept`), sent to Stripe like any reversal. Reports net it out, and the admin Tax panel (Day 27) lists it as "Money kept, lowered".
  - Provider cancel (and its replacement lapsed or declined into a refund), abandoned, provider no-show, admin cancel, a problem-report refund before the event: full reversal.
  - Customer no-show: tax kept, but the admin's refund reverses its share in proportion (`flat_amount`); the same for a problem-report refund after the job or a goodwill refund.
  - A refund made in Stripe's dashboard: `flat_amount` for the part no Bachi refund explains.
  - A price drop, any replacement, a mixed change (any negative line) or an address change, even when the price goes up: rebase (reverse every live sale on the booking, record one new whole-booking calculation at the event address, now the new one, and charge or refund only the tax difference; the booking's event address columns move with it).
  - A lost bank dispute: `flat_amount` of the disputed part not already refunded; a later win records the sale again.
- First-booking discount (`first_booking_claims`, its own "First-booking discount" price line), with its own rules, not Day 20's Bachi-code ones: the running automatic code (FIRST10, seeded on Day 20) applies without typing at checkout and quote Accept and book for an account that has never paid for a booking; once per account, email and card; one waiting request at a time. Reserved at request, used at the first charge (not at completion), given back if never paid or fully refunded. The larger of it and a typed code wins, a tie goes to the first-booking discount, and a newer automatic code replaces the running one. A card that already had it gets the full price and "This card has already been used for a first-booking discount." (409 `first_booking_card_used` with `totalCents` on request or accept).
- Admin: Reviews screen (remove with a note, restore).
- Friday: deploy and demo M3.

**Done when**
- [ ] With the cap at its 50% default, a 60% provider code reads "50% off — capped by Bachi’s limit" and takes off exactly 50%; an amount code above the cap shows the capped dollar amount
- [ ] Tax on the receipt equals Stripe Tax's calculation
- [ ] A Bachi code on a booking leaves the provider's pay at the full price
- [ ] A card that already had the first-booking discount shows the full price with the reason
- [ ] Removing the only low review updates the rating everywhere at once

**If behind:** the M3 walk-through comes first. The admin Reviews screen and the first-booking discount are finished first thing on Day 21, before its own work.
