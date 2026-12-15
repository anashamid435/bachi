# Week 6 (days 26–30): the full admin panel and the remaining rules

**Goal:** the admin panel reaches its full set of screens (33 in `docs/admin-capabilities.md`) with every queue, record, setting and report; listing checks, per-event insurance and analytics are in (the launch offer is in since Day 17).

**Milestone M5 (Friday 22 January, Day 30): feature complete.** Every requirement row in `docs/plans/00-implementation-plan-index.md` "Detailed traceability" is built or recorded as a client-owned launch gate.

The admin page folders (32): Acceptances, Account, Add-ons, Admins, Analytics, Audit log, Auth, Bookings, Categories, Dashboard, Disputes, Documents, Emails, Flags, Forms, Insurance, Launch Offer, Legal, Listing changes, Markets, Message flags, Notifications, Packages, Payments, Payouts, Promo codes, Providers, Reviews, Risk flags, Settings, Users, Website pages. Most exist in a basic form from earlier weeks; this week finishes them.

---

## Day 26 (Mon 18 Jan): admin frameworks, accounts, message emails, moderation

**Read first:** `specs/2026-10-12-account-detail-redesign`, `backend/CLAUDE.md` Account lifecycle and Admin identity and guardrails, `docs/requirements/09-admin-panel.md`, `docs/admin-capabilities.md`, `specs/2026-10-27-p16-email-and-reviews` (message emails), `specs/2026-10-26-p15-booking-messages` (the admin's view), `specs/2026-10-27-provider-card-fee`.

**Build**
- Finish the shared queue framework (waiting time on every row, claim, decide with reason) and settings framework (versioned, elevated-only fields marked).
- Customer account page tabs: Overview · Bookings · Promo Codes · Flags · Terms accepted · Account history. The Promo Codes tab lists the Bachi codes the customer used, holds or has an override for (`GET /admin/users/:userId/promo-codes`, 10 a page) and opens the per-customer Allow, Stop and Extra uses window (`PUT /admin/users/:userId/promo-codes/:code`, any admin, audited; backend from Day 25). A customer page has no Actions tab: its buttons (Suspend, Reinstate, Start takeover review, and Turn off two-step sign-in for elevated admins while it is on) sit in the page header (`UserActions`), only those that apply. The Flags tabs on both account pages read the same rows as the Flags queue (Day 5).
- Provider account page: add the remaining tabs to the page Day 10 started (Overview, Profile, Services, Packages, Area & availability, Identity, Insurance, Documents and Applications already exist): Add-ons and Promo codes (inside Packages) · Money · Bookings · Flags · Terms accepted · Actions (every account button lives on Actions; the Featured card moves here).
- Account lifecycle:
  - A customer or provider closes their own account from Settings (`POST /users/me/deactivate`, password; built on Day 6). It answers 409 with the open `obligations` (registered through `AccountObligationsService`; bookings register unfinished bookings, open changes and reports).
  - Any admin suspends and reinstates (`POST /admin/users/:id/suspend|reinstate`). Each takes a reason, is audited in its transaction and never targets admins. Suspend lists the open obligations and upcoming bookings but is not blocked by them, and signs the account out.
  - Switch on the Suspend decision on Message flags (built today, below): it calls the same `AdminService.suspendUser` after the flag is recorded, and returns the open `obligations`. If the suspension is refused (already suspended), the flag stays decided and the admin sees why.
  - There is no admin deactivate: only the owner closes their account. `backend/CLAUDE.md` still names `/admin/users/:id/deactivate`, but that route was removed on 5 Oct 2026. Ask the owner before adding one.
  - An `account_takeover` flag (raised by an admin since Day 5, or by "This wasn't me" since Day 12) signs the account out everywhere. `@BlockDuringTakeoverReview()` freezes credential, profile, card and payout-detail changes. `GET /users/me` shows `restrictions.payoutHold` (takeover review, suspended, deactivated), but the payout run does not read it today; ask the owner before making it stop payouts. The flag closes when the owner resets their password or an admin resolves it (`POST /admin/account-flags/:flagId/resolve`).
- New-message emails after 5 unread minutes, one per chat per 30 minutes; event reminders 7 days and 24 hours before (`event-reminder` job), lead times in Fees & limits › Emails.
- Admins read a booking's chats once a problem report or bank dispute has been made on it, at any status, decided ones included (`GET /admin/bookings/:id/messages`, 10 at a time, audited; otherwise 403 `messages_not_open`). Build the endpoint and the evidence pack's chat PDF transcript today; the chat view goes on the booking's Problems tab on Day 27.
- The provider's Money tab (above) gets its contents: held, coming next, sending, sent this month, owes Bachi, failed; the money record and payouts (10 a page); what waits in their Stripe balance and the bank payouts table; Hold Payouts (any admin) / Release Payouts (elevated only); the hold's reason stays with the team, with an optional "Note for the provider"; Release Bank-Change Hold; release of a `bank_payout_failed` hold (elevated); Release All Holds (skips `no_pin` and `event_insurance`); Correct Balance (elevated from $500); "Coming off next payouts" with Waive on a card fee.
- Moderation screens: Risk flags (dismiss, warn, actioned) and the phrases list on Message flags. The Reviews screen exists since Day 20, the Promo codes screens since Day 25, and the Message flags screen is built today (below).
- Admin: Message flags (dismiss or warn; the Suspend decision calls the account suspension `AdminService.suspendUser`, so it is switched on today together with `POST /admin/users/:id/suspend`; the phrases list is in the moderation screens below).

**Done when**
- [ ] Suspending an account lists its upcoming bookings first and signs it out
- [ ] Closing an account with an unfinished booking is refused with the obligations listed
- [ ] Every table in this day's screens pages, searches and filters on the server
- [ ] With message emails switched off, a new message rings the bell but sends no email
- [ ] A booking that never had a problem report or bank dispute gets 403 `messages_not_open`; one with a decided report still opens its chats
- [ ] A phone number sent in pieces shows on Message flags as one flag with the whole number

---

## Day 27 (Tue 19 Jan): admin bookings and allergy note deletion

**Read first:** `specs/2026-10-28-p17-admin-operations`, `specs/2026-11-17-stripe-sales-tax` (the admin's tax rows), `docs/requirements/requirement-changes.md` items 21 and 50, `specs/2026-10-26-dietary-notes-retention`.

**Build**
- Bookings › All bookings: the "Needs attention" Show filter (waiting for approval, reports, PIN locked, arrival missing, completed without PIN, replacement, high pass-on costs, refund or payout failed, problem, bank dispute), status, date and reference search, all on the server.
- The booking page:
  - A sticky header: reference, status, date, customer → provider, Charged · Refunded · Provider keeps · Bachi keeps, and "Needs attention" lines that open the right tab.
  - Tabs: Overview · Money (payments; refunds, each failed one with Try Card Again and Mark as Refunded over Day 21's routes, plus admin refund with the server's split preview; payouts; tip; receipt with Resend; the Sales tax panel by code) · What was booked (with Changes) · Problems · Timeline · Terms · Actions.
  - Overview's Needs-attention cards (`attentionCards.tsx`), each with its button: PIN locked → Allow 5 More Tries (`POST /admin/bookings/:id/pin-tries`); arrival missing → Confirm Arrival (`POST /admin/bookings/:id/arrival`, also in the header and on the Actions tab); completed without PIN → Clear Flag (elevated, `POST /admin/bookings/:id/no-pin/clear`); plus the open report's Decide Report. All three routes exist since Day 16.
  - Problems holds: no-show and claim reports with Decide; Day 24's problem report card (`DisputeCard`) and bank dispute card (`ChargebackCard`, with its development-only `devChargebackButtons.tsx`), moved here from the basic booking page, with Evidence for the Bank added to `ChargebackCard` (it opens today's chargeback evidence page); and the booking's chats from Day 26's `GET /admin/bookings/:id/messages` (`bookingMessages.tsx`), shown once a problem report or bank dispute has been made on the booking, decided ones included (otherwise the tab says there is no problem report and no bank dispute).
  - Old `?tab=receipt|changes|reports` links open the tab that holds them now.
  - The Sales tax panel's routes over Day 20's rows: `GET /admin/bookings/:id/tax` (10 a page) and an elevated admin's Record Again, `POST /admin/bookings/:id/tax/:rowId/retry` (audited `admin.booking.tax_retried`).
  - The replacement queues and the Find a provider screens exist since Day 21.
- Bookings › Provider cancellations (`/bookings/cancellations`):
  - Providers are ranked by cancellations (total, last 90 days, under 24 hours' notice), with confirmed no-shows and abandoned jobs beside them, plus a dashboard card.
  - Open a row to see each cancellation with a Counts column and Mark Unavoidable (`POST /admin/provider-cancellations/records/:id/unavoidable`, any admin, reason 10–500 characters, row-locked, audited `admin.provider_cancellation.unavoidable`, no undo; a second mark is 409 `cancellation_already_unavoidable`). It fills Day 21's `unavoidable_at`, `unavoidable_by_id` and `unavoidable_reason` columns, which every count already skips. An unavoidable one stays listed ("7 + 1 unavoidable") but is left out of every count, the card and the provider finder.
- Chargeback evidence page (`/bookings/:id/chargebacks/:chargebackId/evidence`): the pack's parts in order, sent once by an elevated admin.
- The booking's Money tab: the Provider payout card (hold or release this booking's payout, the tip with Undo Tip, Pay Provider Now) and the card fee card with Waive Fee.
- `dietary-retention` queue: an hourly job deletes the words of every note whose event ended more than `privacy.dietaryRetentionDays` ago (90), skipping held notes. The holds (an admin's, `POST /admin/bookings/:id/dietary-hold` and `…/release`, and the automatic one while a problem report or bank dispute is open) need Day 24's tables and today's booking page, so they are built today too: the admin's Hold and Release sit in the dietary note panel on the booking's Overview tab.

**Done when**
- [ ] Refunds of $1,000 or more are refused for standard admins
- [ ] A cancellation marked unavoidable stays listed but drops out of every count
- [ ] Every "Needs attention" line on a booking opens the tab that holds it
- [ ] A note whose event ended more than 90 days ago loses its words on the next hourly run, unless it is held

---

## Day 28 (Wed 20 Jan): payments, payouts, dashboard, analytics

**Read first:** `specs/2026-10-28-p18-admin-settings-and-reports`, `specs/2026-11-02-payout-shortfall-tax-settings-reports`, `docs/requirements/requirement-changes.md` item 61, `specs/2026-10-27-payout-bank-change-hold`, `specs/2026-10-28-p19-admin-analytics`, `docs/requirements/10-analytics-and-tracking.md`, `specs/2026-11-17-stripe-sales-tax` and `specs/2026-11-20-add-on-tax-codes` (the CSV's tax columns).

**Build**
- Payments:
  - Summary figures for a date range (New York days), with **Commission** and **Service fees** as two separate figures, never one "fees" line.
  - Tabs Charges · Refunds · Bank disputes · Receipts (View, PDF, Resend) · Failed. Each tab has server counts, 10 a page, search and a filter.
  - The Revenue report: what Bachi kept less card, dispute and promo costs, with the first-booking discount shown apart from other Bachi codes.
  - Export Bookings CSV (elevated), one row per booking, with a "Bookings CSV dates" choice: By event date (the default, `dateBy=event`) or By first charge (`dateBy=charge`). Revenue counts bookings by their first charge, so the CSV's column totals equal Revenue only when exported By first charge.
    - Columns, in this order (`HEADER` in `admin-booking-report.provider.ts`): Booking, First charged (UTC), Customer email, Provider, Event date, Event city, Event state, Event ZIP, Tax code, Taxed amount, Not taxed, Sales tax collected, Sales tax refunded, Net sales tax, Sales tax by tax code, Tax jurisdictions, Service subtotal before discounts, First-booking discount, Other Bachi discount, Provider promo discount, Customer service fee, Provider commission, Founding commission waived, Paid to provider by Bachi, Refunds and lost disputes beyond our fees, Bank dispute fees, Bachi keeps (before card fees), Payout sent from Bachi balance, Stripe processing fee, Provider payout, Founding status, Charged, Refunded, Taken back by banks, Travel, Tip.
    - "Sales tax by tax code" lists each code as `txcd_20030000: collected 4.12 tax on 46.40, refunded 4.12 tax on 46.40`, then `Kept (not taxed): 24.70` for money kept from a cancellation, joined by "; ". Amounts have no dollar sign.
  - Export CSV (elevated, `GET /admin/payments/export.csv?from=&to=`, New York days), beside Export Bookings CSV in the page header: every charge and refund in the range (`booking_money_entries`), one row each.
  - "Refunded" (the tile, Revenue's "Refunded to customers", the Refunds tab, the CSV's Refunded) is card refunds only. What banks took back on lost disputes has its own line, the Bank disputes tab and the CSV's "Taken back by banks" column.
- Payouts:
  - Waiting to be paid with the full Pay Provider Now screen (backend from Day 23).
  - Payout accounts: approved providers whose Stripe account isn't ready, and ready ones whose tax details aren't verified; a Tax details column (Not started, Tax details needed, Stripe is checking, Verified, Needs fixing, with Stripe's reason) and a tax filter (needed, checking, failed); Remind once a day (asks to finish the payout account, or to add tax details on a ready row); Export Tax Status CSV (elevated).
  - Try again for refused transfers.
  - The Run Payouts Now (test only) button over Day 22's test-only `POST /dev/payouts/run` (registered only while test tools are on), development builds only.
- Dashboard (`GET /admin/dashboard/summary`): tiles for Customers, Providers, Pending verification, Suspended, Deactivated, Applications to review, Open account flags, Payout bank changes and Emails not reaching people, each opening its filtered list; a Revenue panel (commission and service fees apart, this month and all time); the Provider cancellations card (Day 27); Recent activity from the audit log. Queue counts are not dashboard tiles: Message flags shows its count on its side-menu item (Listing changes adds its menu count on Day 29).
- Payouts: the "Payout bank changes" panel above the Payouts table (provider, before → after, held since, Release with "How the change was checked", elevated); the dashboard's Payout bank changes tile opens it.
- Admin Analytics:
  - Money, Bookings, Customers, Providers and Trust & safety tabs.
  - One shared period (7, 30, 90 days, 12 months or dates), compared with the period before.
  - Charts by day, week or month; breakdowns by service, city and reason; a Right now box.
  - The client's ten launch numbers, on New York days, from live SQL.
  - City breakdowns read `bookings.market_id`, set since Day 12. Providers shows unavoidable cancellations apart.

**Done when**
- [ ] The bookings CSV has all 36 columns in order, the tax ones filled for a taxed booking
- [ ] Exported By first charge, the CSV's column totals equal the Revenue screen for the same dates
- [ ] Pay Provider Now is refused while any hold, report or dispute stands, and says which
- [ ] Every table in this day's screens pages, searches and filters on the server
- [ ] A changed bank shows under Payout bank changes and on the dashboard, and only an elevated admin can release it
- [ ] Every analytics figure for a period equals the count of the matching records

---

## Day 29 (Thu 21 Jan): settings and listing checks

**Read first:** `specs/2026-10-28-p18-admin-settings-and-reports` (Fees & limits), `specs/2026-12-11-listing-checks`.

**Build**
- Fees & limits complete: one card per settings group. Each card has an elevated Change window with only its values, and each save is a new version with a note, listed in History. The cards:
  - Customer bookings: switch, title, message (built on Day 15; check it here).
  - Fees: commission 8%, service fee 7%.
  - Pass-on costs: on-the-day cost cap of package and add-ons (code default 25%; staging uses 15% to match the 12.02 Terms §21, set on Day 17, so leave it at 15%), receipt required above $25, a declared cost at most $500, review above $150.
  - Suspicious bookings: a new account under 24 h with $1,000+, 5 requests in 60 min, 3 failed cards in 30 min.
  - Promo Codes: largest discount 50%.
  - Cancellation refunds: the tiers.
  - Tips: 15/20/25%.
  - Bartending: hold for approval (its card and the hold are built on Day 15).
  - Privacy: dietary notes 90 days.
  - Elevated admin limits: $1,000 refunds, $500 corrections.
  - Booking deadlines: customer window 48 h, no-PIN abandon 48 h.
  - Sales tax: collect switch, service fee taxable (the card and its switch-on checks are built on Day 20; check it here).
  - Emails: message wait and gap, two reminder lead times.
- The provider's 24-hour response time stays a code constant (`BOOKING_RESPONSE_HOURS`), not a setting.
- `listing-checks` (A24):
  - For approved providers only, every save of profile, service answers, packages, add-ons and pass-on travel cost names (`PATCH /provider/profile/travel-costs`, area `travel_costs`; customers read the names on the price breakdown) runs the Day 25 contact check (`CircumventionDetector`) on the changed text. Quote offers are recorded only when something is found.
  - The edit goes live at once and records a `listing_changes` row: one open row per provider and item, with the first "before" kept and "after" always the newest.
  - Every later edit is recorded for a human check, also when nothing is found: profile text, the account photo, service answers (photos added and removed show as thumbnails), services added or removed, and new or duplicated packages and add-ons. Prices, hours, availability, travel distances and prices, cost amounts and places, on/off switches and archiving are not recorded.
  - Admin › Listing changes has four tabs: Contact details found · To check · Checked · Hidden listings. Each is 10 a page with a provider search.
  - Looks Fine (optional note) and Hide Listing (note to the provider, 10–500 characters) are decided once and audited.
  - Each decision sends the row's save count as `expectedSaves`. If the provider saved again meanwhile it is refused, 409 `listing_change_updated` ("The provider saved this again since you opened it…"); the window keeps the typed note and the row shows the newest version. The list and an open row follow new saves live over `listing:changed`.
  - A hidden provider leaves search. Their page says "Provider not found", and new bookings, quotes and replacement offers get 409 `listing_hidden`, until Show Listing Again (built today with the provider's side, below).
  - The `listing_contact_found` bell rings when a row is first flagged.
  - The Listing changes side-menu item shows a live count of waiting rows, beside Message flags.
- Listing checks, the provider's side (the admin side is above): Hide Listing sends a bell and an email "Your listing is hidden" (the note under "What to fix", Open Settings). `GET /users/me` carries `provider.listingHidden`. Every provider page shows `ListingHiddenBanner` (in `ProviderFrame`) with the note and Contact Support; the "Your Profile Is Live" card is not shown, Settings › Application says the listing is hidden, and View Public Profile becomes a greyed-out "Public Profile Unavailable". The bell's live signal re-reads the account, so this follows without a refresh. Show Listing Again (any admin, note optional) sends "Your listing is no longer hidden" by bell and email, and rewrites every earlier "Your Listing Is Hidden" bell to "Your Listing Was Hidden … It has since been shown again." (`LISTING_HIDDEN_BELL_PAST`), off the to-do list. Bookings, waiting requests, payouts and messages carry on while hidden.

**Done when**
- [ ] A settings change applies to new bookings only; an existing booking keeps its own values
- [ ] A live provider's package saved with a phone number goes live, shows under Contact details found and rings the bell
- [ ] Every elevated-only field is read-only for a standard admin
- [ ] Hiding a listing shows the provider the banner and the bell without a refresh, and Show Listing Again removes the banner

---

## Day 30 (Fri 22 Jan): per-event insurance, packages, traceability, M5

**Read first:** `specs/2026-12-01-per-event-insurance`, `docs/plans/2026-10-13-insurance-expiry-notices.md`, `docs/plans/00-implementation-plan-index.md` "Detailed traceability".

**Build**
- Per-event insurance switch per service (`PUT /provider/insurance/per-event`): such a service counts as done, is bookable any date, never hidden for missing cover.
- A confirmed booking whose day no yearly policy covers gets `event_insurance = 'needed'` with two deadlines. A booking is confirmed by an accepted request, a booked quote, a card paid later, a replacement or a date change.
  - The certificate must be sent within 24 hours, but never later than the approval deadline.
  - It must be approved by 12 hours before the start, or by the start if that point had already passed.
  - Missing either deadline is a system provider cancellation (`no_event_insurance`).
- A certificate is an `insurance_policies` row with `booking_id`, sent on the service's normal insurance form from the provider's job or request page (`EventInsurancePanel`: deadline, send, review state). Every reader of yearly policies (cover checks, the expiry job, the public badge, the admin provider page) skips rows with `booking_id`.
- Nothing can be sent after the approval deadline (409 `event_certificate_late`); a correction sent after the send-by deadline is still taken. A certificate is "on time" (`insurance_policies.sent_on_time`, decided when sent) only if it is the first one sent by the send-by deadline, or a correction of one that was. Cancellation notes name the reason: `not_sent`, `not_approved` (sent back or rejected and not corrected) or `sent_late` (sent late and still waiting at the approval deadline).
- Accepting under 48 hours needs the certificate sent first, under 12 hours approved first; a request further out shows a heads-up on accept (`onAccept`).
- A certificate sent on time but still waiting at the approval deadline lets the booking go ahead with its pay held (`event_insurance` hold). A rejection or send-back before the start still cancels.
- The `event_insurance` hold ends when the certificate is approved: the approval sets `event_insurance = 'approved'` and releases the hold in the same transaction ("Event insurance certificate approved"). Withdrawing the certificate because the booking no longer needs it (for example, a yearly policy approved later now covers the day) releases it too. An elevated admin may also release it by hand (`POST /admin/payout-holds/:id/release`, reason, audited `admin.payout.release`), which sends the provider the `event_insurance_released` bell and email (Day 22's `PayoutNotifierProvider`, sourceKey `event-insurance-released:<holdId>`). Release All never touches it.
- Notices:
  - Provider: the send-by notice when the booking is confirmed; a reminder 6 hours before the send-by deadline if nothing has been sent (never within an hour of the first notice); each review decision; the cancellation.
  - Elevated admins: the review bell, a reminder 4 h before the approval deadline, and at the deadline an urgent bell and email.
- A yearly policy approved later releases the waiting bookings it covers and withdraws their certificates, with a "No Event Certificate Needed" bell per booking. A declined, expired or unpaid request's certificate is withdrawn too.
- Admin: Insurance reviews tags a certificate "One event · <reference>", has a Show filter (Policies, Event certificates) and marks one waiting past its approval deadline "Deadline passed" ("Deadline passed · pay held" while its pay is held). The admin booking page has an event insurance panel.
- Customer: the booking reads "Event insurance: Being confirmed" until approved, then "Confirmed".
- Packages:
  - `/packages` lists every provider package, 10 a page, with search and server filters: category, state, needs review, and food supply (included, customer supplies, unconfirmed). The list and its version history exist since Day 8; check the filters against this list.
  - `/packages/:id` is a read-only page with Details (every version) and Bookings; today adds the Bookings tab.
- Walk the traceability table and mark each row.
- Friday: deploy and demo M5. M5 closes today.

**Done when**
- [ ] Every timer path (nothing sent by the send deadline, approved, rejected, still waiting at the deadline, covered by a new yearly policy) ends in the right state with the right notices
- [ ] The customer sees "Event insurance: Being confirmed", then "Confirmed"
- [ ] Every traceability row is marked built or recorded as a client-owned launch gate
- [ ] A certificate still waiting at its approval deadline writes one `event_insurance` hold, and the provider's Release All Holds leaves it in place
