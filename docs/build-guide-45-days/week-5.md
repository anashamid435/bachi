# Week 5 (days 21–25): money after the event, and trust

**Goal:** every way a booking can end moves money correctly: cancellations refund by tier, providers are paid on business days with holds respected, disputes and bank chargebacks are decided, and customers and providers talk only inside Bachi.

**Milestone M4 (Friday 15 January, Day 25):** on staging, one booking is cancelled by the customer (partial refund), one by the provider (replacement offered and accepted), one completes and is paid out, one ends in a decided problem report, and every step shows in chat, notices and email.

**Plan for M4:** staging keeps the time skip and test payout run off, and the daily run pays only what fell due before its day. A job's earning is written only when its 48-hour window closes, by the code running at that moment, so this week also deploy mid-week: Days 21–22 on Tuesday evening, Day 23 on Wednesday evening. By Tuesday noon, complete a staging booking whose booked end has passed. Its arrival PIN must have been entered during the event (from 1 hour before the start until the booked end): a job completed without the PIN gets a `no_pin` hold, and Friday's run skips it until an elevated admin presses Clear Flag (`POST /admin/bookings/:id/no-pin/clear`). Its window closes on Thursday on the new code, and Friday's 10:00 New York run pays it before the demo. Pay Provider Now (Day 23) is the fallback.

---

## Day 21 (Mon 11 Jan): cancellations, refunds, replacement screens

**Read first:** `specs/2026-10-20-p12-cancellations`, `docs/plans/2026-10-16-provider-cancellation-and-reassignment.md`, `docs/plans/2026-10-20-refund-retries-and-manual-refund.md`, requirement change 30 in `docs/requirements/requirement-changes.md`, `specs/2026-10-28-p17-admin-operations` (queues and replacement screens).

**Build**
- Customer cancel: a request free; a confirmed booking by its own tiers (full-refund hours, partial hours and %, late %), counted from the original start; travel and pass-on costs always back; the window shows the server's amounts and a passed tier is refused with the new amount.
- Provider cancel: under 24 hours a full refund at once; otherwise a 24-hour hold, the customer may take the refund, an admin may offer a replacement; declined resumes the hold; lapsed refunds.
- Each provider cancellation is one `provider_cancellations` row (provider, booking, reason, note, `hours_notice`). Create the table today with `unavoidable_at`, `unavoidable_by_id` and `unavoidable_reason` (empty for now): every count (the provider finder below, Day 27's screen, Day 28's analytics) skips rows with `unavoidable_at` set. Day 27 adds the Mark Unavoidable route and screen.
- Replacement offer (`GET /admin/provider-finder`, `POST /admin/bookings/:id/replacement/preview|replacement|replacement/withdraw`): priced afresh on the booking's terms (travel from the new provider's nearest base, their own pass-on costs, the customer's original service-fee percentage, today's commission setting); 24 hours to answer, never past the start. On accept, a copy of the booked package and its add-ons is made under the new provider (`service_packages.booking_id`, "Made for a booking", never public), its lines replace every line, the difference is charged or refunded; a provider's code is dropped, a Bachi discount kept at the same amount. Before pricing, the new provider's required documents for the booked service are re-checked (`assertDocumentsCurrent`, Day 10): a missing, unapproved or expired one (such as a bartender certificate) refuses the offer with 409 `credential_required`. The new provider must also have accepted every material Terms and Provider Terms version (`PROVIDER_BOOKING_TERMS`), or the offer is refused with 409 `provider_terms_pending`; then the price is checked against the preview (`expectedTotalCents`, 409 `price_changed`). Its admin screens are built today (Bookings section, below).
- The retrying refund job on the `booking_refunds` table from Day 16: booking charge first, 3 more tries an hour apart, then Try Card Again and Mark as Refunded for admins. Refund kinds record who caused it (`FULL_REFUNDS`: `provider_cancel`, `abandoned`, `provider_no_show`) so Day 22 can charge the card fee.
- Price drops (a change accepted at a lower price since Day 17, a cheaper replacement) refund at once; if that fails, it becomes a `change` or `replacement` row on the same retrying job. Money refunded by hand in Stripe's dashboard (`charge.refunded`) settles the refunds still owed on that payment, oldest first.
- Website: on the customer booking page `/bookings/[id]`, the cancel window (`?cancel=1`, "Cancel Your Booking" or "Cancel Your Request", showing the server's amounts) and, after a provider cancels, the refund-or-replacement card (`#replacement`, also listed on `/requests`). `/bookings/[id]/cancel` and `/bookings/[id]/replacement` only redirect old links there. Provider: Cancel on the job page.
- Bookings section:
  - Replacements and Pass-on costs queues (Mark Reviewed).
  - Find a provider (`/bookings/find-provider`, `GET /admin/provider-finder`, 10 a page): approved, active providers filtered on the server by search (name, email or phone), service (`category`) and city (`marketId`); each row shows the provider's phone and email (admin-only) and their counted cancellations (rows with `unavoidable_at` set left out). Opened from a held booking (`bookingId`), the booking's own provider is left out, each row says whether the provider is free and insured at that booking's time, and `freeOnly=true` keeps only the free ones.
  - The replacement offer screens, on today's backends. The admin booking page shows the customer's and the provider's email and phone (`customerAccount`, `providerAccount` on `GET /admin/bookings/:id`).

**Done when**
- [ ] The refund in the cancel window equals the card refund and the receipt line, odd amounts included
- [ ] A refund that fails four times shows as failed in `GET /admin/bookings/:id`, and `…/refunds/:refundId/retry` and `…/mark-refunded` both work (the buttons sit on the booking page from Day 27)
- [ ] A cheaper change whose instant refund fails becomes a retrying refund and is paid on a later try
- [ ] The cancel window and the email name exactly who is told
- [ ] An accepted replacement shows the copied package on the new provider's packages page, read-only
- [ ] A booking paid on one card, with a later change charged to a second card, then cancelled with a full refund: the receipt (page, email, PDF), the booking's status card and the refund list each name the card each refund really went back to

---

## Day 22 (Tue 12 Jan): ledger, payout run, holds, admin money actions

**Read first:** `specs/2026-10-21-p13-earnings-and-payouts`, `specs/2026-11-02-payout-shortfall-tax-settings-reports`, `specs/2026-10-27-provider-card-fee`, `specs/2026-10-21-p13-earnings-and-payouts` (admin money actions).

**Build**
- `provider_ledger_entries`: earning, commission, travel when the 48-hour window closes; a cancellation's kept share on the event day; tips; adjustments and clawbacks.
- Card fee on provider-caused full refunds (provider cancel, confirmed provider no-show, abandoned job; not when a replacement is accepted): Stripe's actual fee on the booking's non-tip charges becomes one `processing_fee` ledger row, a debt if nothing is due; bell and email `processing_fee`; any admin may Waive Fee once with a reason (`POST /admin/bookings/:id/card-fee/waive`), and a fee of $500 or more needs an elevated admin.
- Create the empty `booking_disputes` (status `open | escalated | decided`, `from_provider_cents`, `commission_waived_cents`, `decided_at`) and `booking_chargebacks` (`outcome`, `inquiry`, `provider_share_cents`, `allocated_at`) tables now: the run, every send, the job-due rows and `holdReasons` read them. Day 24 fills them and adds their rules and screens.
- Daily payout run at 10:00 New York on business days (no weekends, no US federal holidays): one Stripe transfer per customer payment (`source_transaction`), less any debt, idempotency key per payout; a refused transfer is never retried by itself.
- Test-only `POST /dev/payouts/run` (`PayoutsDevController`, admin, audited `dev.payout.run`, registered only while test tools are on, like `/dev/bookings/:id/skip`; off on staging): runs the same payout run at once and pays everything due up to now, on any day. Use it twice in a row for today's first Done-when check. Day 28 puts its button on the Payouts screen.
- Disconnect payouts (Day 19) now also answers 409 `payout_account_in_use` while money is owed (unpaid `provider_ledger_entries`, `payout_id IS NULL`) or a payout is scheduled, sent, or failed and not resent ("Money is still due or on its way to this account. Disconnect once every payout has arrived."). This check is waived when Stripe rejected the account or no longer has it (`cannotReceive`).
- Only what no customer payment covers comes from Bachi's balance, and that part waits, whole, until Stripe's available balance covers it (admin alert). Collected sales tax is never payout money.
- `transfer.reversed` (payments webhook): all taken back → the payout `failed` (provider told, admin Try again); part taken back → a new failed payout for just that part.
- Hourly `payout-resend`: re-queues scheduled payouts older than 15 minutes (Day 23 adds the bank payout sweep to it).
- `payout_holds` (table from Day 16) of five kinds only: `admin` (optional `providerNote`), `bank_change`, `no_pin`, `event_insurance`, `bank_payout_failed`; `booking_id` null holds every payout. Release of a single hold (`POST /admin/payout-holds/:id/release`, with a reason) is elevated and refuses a `no_pin` hold with 409 `hold_is_no_pin_flag`: only Clear Flag (`POST /admin/bookings/:id/no-pin/clear`) ends it. Release All releases only `admin`, `bank_change` and `bank_payout_failed` holds, never `no_pin` or `event_insurance`. Problem reports, bank disputes, a waiting card and an unready payout account are not hold rows: the run and every send check them apart (`DISPUTE_HELD_BOOKINGS_SQL`, `payoutsAllowed`).
- Providers see every reason as `holdReasons` (`problem_report`, `report`, `bank_dispute`, `bank_dispute_lost`, `card_waiting`, `booking_hold`, `no_pin_check`, `event_insurance_review`, `provider_hold`, `bank_change`, `bank_payout_failed`, `payout_account`, `tax_info`, `not_due_yet`); only the `providerNote`, never the team's `reason`.
- Admin money actions: Correct balance (`POST /admin/providers/:userId/adjustments`, signed `amountCents` and a reason; elevated at $500 either way, `approvals.elevatedAdjustmentCents`; one `adjustment` row, audited `admin.payout.adjusted`). Hold a provider's payouts (`POST /admin/providers/:userId/holds`) or one booking's (`POST /admin/bookings/:bookingId/payout-hold`), with a reason and an optional `providerNote`. Their buttons go on the Money tabs on Days 26 and 27.
- Provider payout notices (`PayoutNotifierProvider`, bell plus email, words in `payout-notices.constants.ts`): `payout_sent`, `payout_failed`, `payout_reversed`, `clawback`, `adjustment` (with the admin's reason), `processing_fee` and `processing_fee_waived`. The reminders (`payout_setup_reminder`, `tax_details_reminder`) come with Day 28's Remind, `bank_payout_failed` on Day 23 and `event_insurance_released` on Day 30.
- Providers list: a Show filter (Everyone / Owes Bachi / Featured; the API takes `owes` or `featured`). Owes Bachi adds an Owes Bachi column; Featured lists the providers featured since Day 11.

**Done when**
- [ ] A payout run started twice sends each payout once
- [ ] A provider-caused full refund writes one `processing_fee` row, a debt when nothing is due; `POST /admin/bookings/:id/card-fee/waive` without a reason is refused, works once with one, and needs an elevated admin from $500 (the Waive buttons come on Days 26 and 27)
- [ ] Release All releases an `admin` hold and leaves a `no_pin` hold (Day 16) in place; releasing that `no_pin` hold on its own is refused with 409 `hold_is_no_pin_flag`
- [ ] Collected sales tax is never part of a payout
- [ ] Correct Balance of $500 or more, either way, is refused for a standard admin

---

## Day 23 (Wed 13 Jan): bank payouts, tips, earnings, admin refunds, no-show decisions

**Read first:** `specs/2026-12-10-manual-provider-payouts`, `specs/2026-10-27-payout-bank-change-hold`, `specs/2026-10-27-pay-provider-now`, `specs/2026-10-21-p13-earnings-and-payouts` (tips), `specs/2026-10-20-p12-cancellations` (admin refunds), `specs/2026-10-15-booking-day-and-changes` (no-show decisions), `specs/2026-10-28-p17-admin-operations` (admin cancel).

**Build**
- Manual bank payouts (`provider_bank_payouts`) after each transfer and hourly, only with no hold; `payout.paid|failed|canceled` on the Connect webhook (`/webhooks/stripe/connect`, `@SkipAllThrottles()` like the other Stripe webhooks); a refused bank payout opens a `bank_payout_failed` hold, rings the urgent elevated bell (`AdminNotificationsService.notify`) and emails admins and the provider. The hourly `payout-resend` now also runs the bank payout sweep.
- Missed Stripe messages: hourly and at start, read the last 30 days of `transfer.reversed` events not in `stripe_webhook_events` and apply each through the webhook's own code (Day 24 adds the `charge.dispute.*` types). Before every bank payout, read Stripe's bank payouts of the last 10 days and settle them, so a refused one is never sent again.
- Bank change detection by fingerprint (`PayoutBankWatchProvider`) in three places: the Connect bank events (`account.external_account.*`), the v2 account events, and a check before every payout is sent. The first bank is only remembered. A change opens a provider-wide `bank_change` hold (`bank_before`/`bank_after`), is audited (`payout.bank_changed`), emails every admin, rings the admin bell, and tells the provider by bell and a security email ("Wasn't you? Contact support"). A further change under an open hold reads "X, then back to Y", never "from ••••6789 to ••••6789".
- `GET /provider/payouts` returns `paused` (`payoutsPausedFor`, from the provider-wide open holds only, booking holds left out): `bank_payout_failed` first, then `bank_change`, then `team` for any other; null when none. Website: the Settings › Payment card and the checklist's payout row never read plain "ready" while it is set (QA B37-08):
  - `bank_change`: "Your payouts are paused while we check the new bank you added in Stripe. They start again once it’s confirmed."
  - `bank_payout_failed`: "Your payouts are paused because your bank refused one. The money is safe in your Stripe balance. Check your bank details, then contact support."
  - `team`: "Your payouts are paused by our team. See Earnings for why, or contact support."
- Disconnect payouts is also refused while money sits in the provider's Stripe balance (`stripe_balance_cents` + `stripe_balance_pending_cents` above 0: "Money is still in your Stripe balance, waiting to go to your bank. Disconnect once it has arrived."), with the same `cannotReceive` waiver.
- Tips once per booking while the job is in its 48-hour window, at most the service part, presets 15/20/25% from settings, 100% to the provider, charged on its own (`tip:<id>`) and paid even while the booking's other pay is held. Admin undo (`POST /admin/bookings/:id/tip/reverse`, reason 10–500 characters) refunds only the tip's charge. Once the tip was paid out it needs `fromProvider` (`next_payouts` or `bachi`), and taking $500 or more back from the provider needs an elevated admin (`approvals.elevatedAdjustmentCents`, 403 `elevated_required`).
- Pay Provider Now backend (`POST /admin/bookings/:id/pay-provider-now`, elevated, reason): closes an open window and sends that booking's pay at once; refused while a report, dispute, waiting charge, hold or unready account stands (an open no-PIN flag is 409 `no_pin_not_cleared`; also `pay_now_not_finished` and `nothing_to_pay`). A bare admin button for now; the screen comes on Day 28.
- Admin extra refund on cancelled or no-show bookings (`POST /admin/bookings/:id/refunds`, preview `…/refunds/preview`, elevated from $1,000): taken from the provider's kept share first, before commission; once the booking's pay went out, from the provider only when the admin marks it their fault.
- Website: `/pro/earnings`, `/pro/earnings/[id]`, tip on the customer's booking page. Earnings name every deduction: "Card fee" / "Card fee waived" rows (labels set when read), Card fee and Other columns in Job by Job, and a "Coming Off Your Payouts" card (`GET /provider/earnings/deductions`) while anything is still to be taken. The earnings summary shows "In your Stripe balance" (money transferred to the provider's Stripe account and not yet paid to their bank, "On hold" while a hold stops it) beside On hold and Coming next.
- No-show decisions on Day 17's reports (`POST /admin/bookings/:id/reports/:reportId/decide`): a confirmed provider no-show is `provider_no_show` and refunds everything (with Day 22's card fee). For a customer no-show the admin picks what the provider is paid (`providerPaidCents`, default the whole job; preview `POST /admin/bookings/:id/no-show/preview`). Bachi keeps the same share of its commission and service fee, plus the tax on what is kept on a taxed booking; everything else paid is a `customer_no_show` refund, recorded even at $0, elevated from $1,000. The split is stored in the refund's `breakdown`; the provider's part is a confirmed customer no-show's `earning` ledger row (`no-show:<bookingId>`, due at once). Or the admin rejects the report.
- Elevated admin cancel without penalty (`POST /admin/bookings/:id/cancel`, with a reason; confirmed bookings only, else 409 `admin_cannot_cancel`): cancel reason `admin_cancelled`, an `admin_cancel` full refund, no `provider_cancellations` row, no card fee.

**Done when**
- [ ] A changed bank holds every payout and the provider's settings say payouts are paused and why
- [ ] The earnings page, the job page and the totals show the same amount for a job with a tip and a refund
- [ ] With the Connect webhook switched off, a refused bank payout is caught by the hourly check, opens one hold and is never sent twice
- [ ] A tip is paid even while the booking's other pay is held
- [ ] A decided customer no-show refunds what was paid, less the provider's part and Bachi's matching share, to the cent the preview showed

---

## Day 24 (Thu 14 Jan): disputes, chargebacks, add-on tax codes

**Read first:** `specs/2026-10-22-p14-disputes-and-chargebacks`, `specs/2026-10-29-refunds-wait-on-bank-disputes`, `docs/requirements/06-disputes-and-safety.md`, `specs/2026-10-27-p16-email-and-reviews` (reviews during an open problem), `specs/2026-11-20-add-on-tax-codes`.

**Build**
- Problem reports from either side (reasons, statement, up to five evidence files), one per booking, the other side adds theirs once; everyday reasons from arrival to the window's close, safety, injury, damage and unauthorised charge any time; safety and injury email every admin.
- An undecided report holds payouts and the window. An elevated admin decides once (`POST /admin/bookings/:id/dispute/decide`): pay the provider, refund, or no money; optional commission waiver.
- For a refund, the form starts the provider's share (`fromProviderCents`) at the whole refund, capped at what they earn on the booking less what lost bank disputes already put on them (`maxFromProviderCents`; more is 409 `share_too_large` with `maxCents`; 0 means Bachi pays as goodwill).
- A refund decided before the event (confirmed, not started) must be everything left (409 `refund_must_be_full`), takes nothing from the provider, and cancels the booking in the same transaction with cancel reason `problem_report`.
- An undecided report also holds two earlier rules: the bookings account obligation (Day 13's `BookingRegistrationsProvider`) now also counts a booking with an `open` or `escalated` problem report, whatever the booking's status, so neither side can close their account until it is decided; and the no-PIN abandonment in Day 16's `booking-clock` auto-complete sweep skips a booking whose problem report is undecided (`decided_at IS NULL`).
- Escalate (any admin, with a note: legal, insurance, police; `POST /admin/bookings/:id/dispute/escalate`): the report becomes `escalated`, stays undecided and keeps holding payouts and the window (from Day 27 the automatic dietary-note hold also counts `escalated` reports).
- Stripe `charge.dispute.*` events fill `booking_chargebacks` (table from Day 22) with deadline and fees; added to the hourly catch-up; admins emailed when one opens and 3 days before the deadline; held until won or split by an elevated admin; the evidence pack (booking record, accepted terms, receipt, explanation, files, problem report with its decision and refunds) sent once. The chats join it on Day 26.
- A bank dispute lost before the event ends the booking at once (`cancelled`, cancel reason `chargeback_lost`): the bank already returned the money, so nothing is refunded and nothing is paid out; the provider's time and the promo use are freed.
- Test-only bank disputes: `POST /dev/bookings/:id/chargeback` (admin, audited `dev.booking.chargeback`, registered only while test tools are on, like `/dev/bookings/:id/skip`) opens, wins or loses a pretend dispute (`test_dp_…`) on the booking's own charge through the same code as Stripe's events, so the whole path works on the test payment. Its buttons (`devChargebackButtons.tsx`, development builds only) go on today's bank dispute card (below). These disputes are never sent to Stripe. Use it for today's Done-when checks.
- Refunds wait on bank disputes: what only a disputed payment could pay becomes `waiting` (no try counted, no alert). The dispute closing releases it: won → sent to the card; lost → closed `covered` by the bank's return. Price-drop and cheaper-replacement refunds skip a disputed payment too. The receipt shows "Waiting on your bank's dispute".
- While a real chargeback is open (an inquiry freezes nothing), the booking is frozen with 409 `bank_dispute_open`: change previews and proposals, accepting or paying a change, tips, replacement offers and accepts. Cancelling still works; a provider cancel ends the booking at once instead of the 24-hour hold. The event day carries on.
- A disputed card (by id or fingerprint) is never charged off-session again; accepting a price rise asks for another card (409 `card_choice_required` / `card_disputed`).
- Website: the Report a Problem window on the customer booking page (`/bookings/[id]?problem=1`: reasons, statement, up to five files) and the other side's one response; the same report and response on the provider's job page. `/bookings/[id]/issue` is built today and only redirects old links to `?problem=1`.
- Admin: the Disputes screen (lists; each row opens its booking). On Day 13's basic admin booking page, the problem report card (`DisputeCard`: both sides' words and files, Escalate, Decide through `DecideDisputeModal` — elevated, once, refused while a bank dispute is open) and the bank dispute card (`ChargebackCard`: deadline, fees, Record Who Bears It through `AllocateChargebackModal`, and the development-only `devChargebackButtons.tsx`). M4 decides its problem report here. Day 27 moves both cards onto the Problems tab and adds Evidence for the Bank.
- Reviews: a review posted while the booking has an undecided problem report or bank dispute still posts, but is stored with `during_open_problem` and shown to admins only as "Posted during an open problem"; the admin Reviews screen filters on it (`openProblem`). Such a review also rings the admin bell `review_during_problem` (an update, every admin; words from `ADMIN_WORDS.review_during_problem`), sent from the `review.posted` handler in `admin-notification-events.provider.ts` beside Day 16's `low_review`.
- Add-on tax codes (requirement change 70): `provider_add_ons.tax_code` (empty = the service's code; providers never see it), set or cleared only by elevated admins on the admin Add-Ons screen (`/add-ons`, `GET /admin/add-ons`, built on Day 8; today adds its Tax code column, the Own tax code / Service's code filter and the elevated Set tax code window, `PATCH /admin/add-ons/:id/tax-code`, audited `admin.add_on.tax_code_set`). The Set tax code window uses the same Stripe check (`tax_code_unknown`, Day 20). Each booking line freezes its code (`booking_lines.tax_code`, also on change and replacement lines), and `taxLinesOf` sends Stripe Tax one add-on line per code with discounts spread pro rata (`spreadDiscount`), so Day 20's per-line breakdown shows tax by code.

**Done when**
- [ ] A report's refund share plus lost disputes never pass what the provider earned
- [ ] A decision is refused while a bank dispute is open
- [ ] A completed booking with an open problem report blocks closing the account for both sides and names the booking
- [ ] The evidence pack contains every listed part
- [ ] A cancel during an open bank dispute leaves the refund waiting; winning the dispute sends it
- [ ] A bank dispute lost before the event cancels the booking as `chargeback_lost` with no refund and no payout
- [ ] An add-on given its own tax code is sent to Stripe Tax on its own line
- [ ] A safety report rings every admin's bell live as urgent (`problem_report_urgent`) and emails every admin

---

## Day 25 (Fri 15 Jan): messages, promo code screens, unpaid extra work

**Read first:** `specs/2026-10-26-p15-booking-messages`, `docs/requirements/07-messaging-and-notifications.md`, `docs/plans/2026-10-16-provider-promo-codes.md` (admin screens), `specs/2026-10-26-bachi10-first-booking-code` (Bachi codes), `specs/2026-10-21-p13-earnings-and-payouts` (unpaid extra work and travel claims).

**Build**
- `messaging`: one general chat per customer and provider, one chat per booking; attachments (PDF, JPEG, PNG, WEBP; up to 5 per message, 10 MB each); text up to 2,000 characters; 30 messages a minute; read marks, typing, online over Socket.IO.
- A chat is writable only while its booking is pending, confirmed, in progress or service-completed, or a problem report is undecided; never for a replaced provider (who gets a new chat) or a suspended or deactivated person; otherwise 409 `conversation_closed` with the reason. A provider writes first only to a customer with a chat, quote or booking with them (403 `no_contact_yet`).
- Contact details hidden on the server until the booking is confirmed and paid (always in a general chat); phone numbers split across messages caught from the last 5 messages in 10 minutes; a file whose name or PDF text holds contact details refused (`attachment_has_contact`).
- `circumvention`: every match (contact details, payment apps, "book direct", admin phrases) flagged for admins to dismiss, warn or suspend. No AI.
- The Message Monitoring Consent before the first message and after each new wording; a monitoring notice in every chat.
- Opening a chat: `POST /messages/conversations/general` (`providerId` or `customerId`; one general chat per pair, created once), `GET /messages/bookings/:bookingId` and `GET /messages/quotes/:quoteId` (open or create that chat). The inbox `GET /messages/conversations?tab=all|unread|general|bookings&search=&page=` and `GET /messages/conversations/counts` page and search on the server.
- Website entry points: "Message {name}" on `/providers/[slug]` (a visitor signs in first and comes back; providers never see it), a chat button on the customer's and the provider's quote screens, and Message on both booking pages.
- Website: `/messages`, `/messages/[conversationId]`, `/messages/booking/[bookingId]` and the `/pro` versions. `/bookings/[id]/messages` only redirects to the booking's chat. The admin's view of chats and the Message flags screen come on Day 26.
- Promo codes screen: every code and its uses (`GET /admin/promo-codes/:id/uses`), Switch Off and Switch On, each with a reason (`POST /admin/promo-codes/:id/switch-off|switch-on`, audited). Promo codes › Bachi codes (`GET /admin/bachi-promo-codes`, any admin) with New Bachi Code (`POST`, elevated only, audited `admin.promo_code.created`; no edit: switch off or back on, or make a new one; the rules exist since Day 20).
- Per-customer allow, stop and extra uses: the backend today (`GET /admin/users/:userId/promo-codes`, `PUT …/:code`, audited `admin.promo_eligibility.updated`); its window goes on the customer page's Promo Codes tab on Day 26.
- Unpaid extra work and travel claim reports. The provider reports unpaid extra work only once a declined extra's 48 hours for another card have run out, for 48 hours from then, one report per extra. If an admin agrees, the customer's card is charged (refused with 409 `bank_dispute_open` while a real bank dispute is open, Day 24's freeze). If that card is declined again the admin must choose (409 `card_declined_choose` otherwise): `not_paid` (any admin) or `bachi_pays` (elevated only, 403 `elevated_required`). Travel already paid on a customer cancellation is claimed with a receipt within 48 hours; Bachi pays.
- Friday: deploy and demo M4.

**Done when**
- [ ] A phone number sent in three pieces before the booking is paid is caught: the part in the last message is hidden, one flag holds the whole number, and the earlier messages stay as delivered
- [ ] A message sent on a cut connection shows "Not sent" with a retry, in view
- [ ] Every message shows its time and each new day has a date line with the year

**If behind:** the check of file names and PDF text (`attachment_has_contact`) is finished first thing on Day 26, before its own work; contact hiding in text and the consent must be done for M4.
