# Admin Panel — What You Can Manage Yourself

*Plain-language reference for the Bachi admin dashboard. Answers the question: what can your team change without asking a developer?*

*Last updated 21 September 2026. Technical detail lives in [requirements/09-admin-panel.md](./requirements/09-admin-panel.md).*

---

## The short version

The admin panel is built on two reusable frameworks rather than 33 hand-coded screens:

- A **queue framework** — all nine operations queues share one shape: filtered list → detail panel → action → audit entry.
- A **schema-driven settings framework** — every configurable value is a row in a table with a versioned, audit-logged form.

The practical consequence is the real answer to the question: **the next setting you ask for is usually a schema entry, not a development ticket.**

---

## 1. Money and policy

| What | Default | Scope |
|---|---|---|
| Provider commission rate | 15% | Platform-wide in V1 |
| Customer service fee rate | 5% | Platform-wide in V1 |
| Cancellation schedule — number of tiers, hour cut-offs, refund percentages | ≥168h 100% · 72–168h 50% · <72h 0% | Platform-wide, versioned |
| Is the 5% service fee refunded when the **customer** cancels? | Off | Platform-wide, versioned |
| Provider compensation % per cancellation tier | Normal 15% split | Platform-wide, versioned |
| Dispute window length | 48h | Platform-wide |
| Provider response deadline | 24h | Platform-wide |
| Auto-completion grace period after event end | 12h | Platform-wide |
| Reimbursement receipt threshold | $25 | Platform-wide |
| Reimbursement cap per booking | — | Platform-wide / per category |
| Are travel fees commissionable? | Off | Platform-wide / per category |
| Tax rules — jurisdiction × category × line type | — | Platform-wide |
| Stripe tax code per category and per line type | — | Per category |

Per-category and per-provider fee rates are in the data model and the resolution order already, so they become a settings screen later rather than a rebuild — but in V1 the two percentages are set platform-wide.

## 2. Catalogue and markets

- **Create an entirely new service category yourself** and define what information it collects, using the dynamic field builder. "Yacht charters" later needs no deploy.
- **Edit the fields on the five launch categories** (Chef, DJ, Bartender, Photographer, Waitstaff) at any time.
- **Add a new city or market** without a release.

## 3. Legal and compliance

- Publish new versions of the Terms of Service, Provider Terms, Booking Agreement, and Privacy Policy. Publishing a new version never alters acceptances already recorded against the old one.
- Set insurance requirements per category: coverage type, minimum amount, whether a document upload is required, the expiry warning window, and whether missing insurance blocks approval.

## 4. Growth and marketing

- **Promo codes** with minimum booking amount, maximum discount, expiry date, total and per-customer usage limits, and category or provider exclusions.
- **Featured providers.**
- **Email settings** — reminder timings and debounce windows.

## 5. People and permissions

- Create admin users and set their permission tier.
- Edit the two escalation thresholds themselves — refund ≥ $1,000 and provider balance adjustment ≥ $500 are **settings you control**, not numbers baked into the code.

Payout overrides and manual releases, fee and policy changes, account termination, publishing legal documents, and admin user management are always elevated-tier, whatever the amount.

## 6. Day-to-day operations

Provider approvals and rejections · listing edits · booking status changes · provider replacement (including approving a price difference or absorbing it) · refunds and refund overrides · overriding the cancellation policy for a specific booking · payout hold and release · provider balance adjustments · marking a loss Bachi-funded · waiving commission · review moderation · account suspension · dispute resolution.

**Every one of these is logged with the acting admin and a timestamp.** That audit trail is what makes "admin can always override" defensible later — in a chargeback, a legal dispute, or an internal review.

---

## Three things worth knowing inside all of that "yes"

1. **A new category is developer-free to create, but not dependency-free.** It cannot accept bookings until its tax code is set, and that code comes from your CPA. This is deliberate — a guessed tax classification is worse than a category that waits.
2. **Policy and fee changes never rewrite bookings already confirmed.** Each booking carries the terms it was taken under, which is what protects you from a customer arguing the rules changed after they paid.
3. **The refund escalation check is per refund action, not cumulative, in V1.** Several sub-threshold partial refunds on one booking can exceed $1,000 in total without escalating to the elevated tier. The audit log makes the pattern visible after the fact.

## What still needs a developer

- A genuinely new screen, or a new *type* of report.
- A new payment behaviour. Backup withholding is the live example — if your CPA says it applies, it changes what a provider is actually paid, and it is not in the current estimate.
- Anything the dynamic field builder's schema cannot express.
- The V2 items — bulk admin actions, SMS, seasonal market controls, cohort and supply-gap analytics.

## One scheduling note

The admin panel milestone delivers **every screen functional but visually plain**; the QA window after it absorbs the visual pass. Admin has exactly one audience — your own team — and complete-and-plain beats partial-and-polished. No configuration screen is cut, because cutting one would undo exactly the capability this document is about.
