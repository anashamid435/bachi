# Week 7 (days 31–33): hand checking and handover

**Goal:** the whole product is checked end to end by hand on staging, every money figure is reconciled, and the work is handed over with up-to-date docs.

**Milestone M6 (Wednesday 27 January 2027, Day 33, the 45th calendar day): feature complete on staging, checked and handed over.**

Days 31–33 are hand checking and handover only; they take no feature work. Going live on production is not part of this guide. The finished product runs on staging; production setup is a separate piece of work after the 45 days.

---

## Day 31 (Mon 25 Jan): customer and provider walk-through

**Read first:** the "Missed issues" table in `docs/testing/app-quality-rules.md` (the owner's copy, handed over on day 1), `docs/testing/not-tested.md`, the rest of `docs/testing/`.

**Build**
- Walk both website roles through every flow on staging, on a phone-sized and a desktop browser, with a slowed connection for searches, uploads and sends:
    1. Customer: sign up, search, book, quote, pay, change, cancel, PIN, tip, review, report a problem, message.
    2. Provider: sign up, checklist, ID check, insurance, payout account, approval, requests, jobs, extras, earnings, promo codes, per-event insurance.
- Fix every Failed line the same day; write anything left to `docs/testing/not-tested.md` with the reason.
- Read the server log and browser console after each flow.

**Done when**
- [ ] Every customer and provider flow is Passed, or recorded with a reason the owner has accepted
- [ ] Every email kind's small label above its title names its own topic

---

## Day 32 (Tue 26 Jan): admin walk-through and money check

**Read first:** `docs/admin-capabilities.md`, `docs/specification.md` section 6 (how money moves).

**Build**
- Walk the admin through every queue, every decision, every setting, every report and every export, as a standard and as an elevated admin.
- Money check: take one booking of each ending (completed and paid out, customer cancel at each tier, provider cancel with replacement, no-show, problem report refund, lost bank dispute, tip, refund to a second card) and compare the booking page, lists, receipt PDF, emails, Payments, Revenue, Analytics and the bookings CSV.
- Fix every Failed line the same day.

**Done when**
- [ ] Every admin screen is Passed, or recorded with an accepted reason
- [ ] Every money figure matches across page, list, report, email, PDF and CSV for the same bookings

---

## Day 33 (Wed 27 Jan): final staging release and handover

**Build**
- Final deploy to staging from a clean branch; run `seed:admin`, `seed:legal`, `seed:categories`, `seed:promos` on a fresh database once to prove they work from empty.
- Update `docs/specification.md`, `docs/erd.md` and `docs/plans/00-implementation-plan-index.md` to match what was built.
- Handover pack: the final `docs/testing/not-tested.md`, test accounts, how to run each app locally, and the outside gates still open:
    - the CPA's two open questions (requirement change 78): file tax by charge date or event date, and whether a booking keeps the tax rate of its charge day; the tax codes themselves were confirmed on 9 Dec 2026
    - the attorney's final wording for the provider agreements (food safety, open flame), still draft in `backend/src/database/seeds/categories/agreements.data.ts`
    - Postmark webhook switch-on (`POSTMARK_WEBHOOK_USER`, `POSTMARK_WEBHOOK_PASSWORD`)
    - Turnstile keys on staging (site keys first, then `TURNSTILE_SECRET_KEY`)
    - Stripe support's written answer on the longest time captured card money may stay in Bachi's platform balance (requirement change 53; `docs/stripe/2026-10-28-stripe-money-flow-summary.md` still reads "[paste Stripe's reply here]"); if Stripe's limit is shorter than how far ahead a customer can book (no limit today), charging the card closer to the event is new work
- Final demo to the project owner on staging.

**Done when**
- [ ] The owner has a written list of every open gate and every Not tested line, and has accepted it
- [ ] The owner can sign in to the staging admin and open every screen
