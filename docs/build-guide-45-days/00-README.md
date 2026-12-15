# Bachi: build-from-scratch guide (45 days)

Written 11 December 2026. This guide takes one developer from an empty repository to a feature-complete Bachi V1 running on staging, checked and handed over, in 45 calendar days, Monday 14 December 2026 to Wednesday 27 January 2027. Work runs Monday to Friday, every weekday in that window: 33 working days. Days 1–30 build the product; Days 31–33 are hand checking and handover. Going live on production is separate work after that.

Start here, then read the files in order.

| File | What it covers |
|---|---|
| [01-product-and-architecture.md](01-product-and-architecture.md) | What Bachi is, the three apps, the modules and the data model, and the build order |
| [02-setup-and-house-rules.md](02-setup-and-house-rules.md) | Tech stack, accounts and keys to request on day 1, coding rules, daily routine, definition of done |
| [week-1.md](week-1.md) | Days 1–5: foundation, accounts, sign-in (admins with required two-step), admin alerts, settings, legal, audit, staging, error pages, security emails, Postmark webhook, Admins screen, takeover review, account flags, are-you-human check |
| [week-2.md](week-2.md) | Days 6–10: cities, account settings, two-step sign-in for customers and providers, categories and forms, the Google checks watch, provider onboarding, the admin's Users, Packages and Add-Ons lists, insurance and its guide, bartender certificates, admin review, form versions |
| [week-3.md](week-3.md) | Days 11–15: search, featured providers, cookie consent, insurance and certificate expiry, pricing, change of email, booking requests, email preferences, custom quotes, allergy notes, the provider's jobs pages, notifications, the bookings switch, held bartending bookings |
| [week-4.md](week-4.md) | Days 16–20: booking day, the admin bell, reviews, changes, the launch offer, Stripe payments, reschedules, risk flags, payout accounts, receipts, promo codes, tax, the first-booking discount |
| [week-5.md](week-5.md) | Days 21–25: cancellations, refunds, replacement screens, ledger and payouts, admin money actions, no-show decisions, tips, disputes, add-on tax codes, messages, promo code screens, unpaid extra work |
| [week-6.md](week-6.md) | Days 26–30: the full admin panel, message emails, moderation, analytics, listing checks, per-event insurance, the traceability walk |
| [week-7.md](week-7.md) | Days 31–33: full hand check on staging, money check, handover |
| [99-risks-cuts-and-references.md](99-risks-cuts-and-references.md) | What can slip, what to finish last when a day runs long, and where every detail lives in the repository |

## The plan at a glance

| Week | Days | Dates if started Mon 14 Dec 2026 | Goal | Milestone |
|---|---|---|---|---|
| 1 | 1–5 | 14–18 Dec | Foundation | **M1a** (Fri 18 Dec, Day 5): accounts sign up, verify, sign in; legal and audit log work; staging is live |
| 2 | 6–10 | 21–25 Dec | Catalog and onboarding | **M1** (Fri 25 Dec, Day 10): a provider goes from sign-up to approved, and their public page `/providers/[slug]` shows the approved listing (search comes on Day 11) |
| 3 | 11–15 | 28 Dec–1 Jan | Discovery and booking | **M2** (Fri 1 Jan, Day 15): a customer finds a provider and books (test payment); quotes work |
| 4 | 16–20 | 4–8 Jan | Booking day and payments | **M3** (Fri 8 Jan, Day 20): a real Stripe test-mode card flow from request to completion |
| 5 | 21–25 | 11–15 Jan | Money after the event and trust | **M4** (Fri 15 Jan, Day 25): refunds, payouts, disputes, messages and reviews all work |
| 6 | 26–30 | 18–22 Jan | Admin and the remaining rules | **M5** (Fri 22 Jan, Day 30): feature complete |
| 7 | 31–33 | 25–27 Jan | Hand checking and handover | **M6** (Wed 27 Jan, Day 33, the 45th calendar day): everything checked on staging and handed over |

The dates are an example only; shift them to the real start day. Every weekday in the window is a working day, 25 December and 1 January included; weekends are off.

**Out of scope:** going live on production (AWS). The guide ends with the finished product running on staging; production setup is separate work after the 45 days.

## How each day is written

Every day in the week files has the same four parts:

- **Read first**: the project's own spec for that feature. The spec is the source of truth; this guide is the order to build in.
- **Build**: backend, website and admin work, in that order.
- **Done when**: the hand checks that must pass before the day counts as finished.
- **If behind**: what to finish first, and what is finished first thing the next working day, if the day runs long. Nothing is dropped.

## How the plan is kept

The current Bachi is large: about 100 database tables, 146 migrations, 93 API controllers, 86 website pages and 32 admin page folders, built over about ten weeks with many client changes. The guide builds all of it in Days 1–30. The build days are long, about 10 to 11 hours each, and the work is spread evenly across them. To keep to the plan, the developer:

1. Builds from the written specs and plans in `docs/` instead of rediscovering the rules.
2. Uses an AI coding assistant for the repetitive parts (entities, forms, tables, DTOs).
3. Keeps each day's scope, in its written order; a day that runs long finishes its "If behind" items first thing the next working day, before that day's own work.
4. When a day runs long, leaves for last the items in the order given in [99-risks-cuts-and-references.md](99-risks-cuts-and-references.md). Every item is still built: it is finished first thing the next working day (a Friday's leftovers on the Monday after), before that day's own work. Day 30's leftovers are closed on Day 30 itself, because Days 31–33 take no feature work.
