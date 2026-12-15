# 99. Risks, order of work and references

## Risks that can break the 45 days

| Risk | Early sign | What to do |
|---|---|---|
| Outside keys arrive late (Stripe, Postmark, Google, S3, staging server) | Not received by day 3 | Keep building on the test stand-ins (a Stripe key that arrives early stays off with `PAYMENTS_PROVIDER=test` until day 18 locally and day 19 on staging); tell the owner each day which feature waits on which key |
| Money rules take longer than one day each (weeks 4–5) | Day 18, 21 or 22 not done by its evening | Keep the backend rules on time; money correctness comes before screens. A screen that runs long is finished first thing the next working day, before that day's own work |
| The form engine (day 7) grows | Day 7 not done by day 8 noon | Ship profile and package forms first; booking forms must be ready by Day 12, whose checkout asks their questions |
| Hand testing is skipped to save time | `docs/testing/not-tested.md` grows past 20 lines | Stop new work for half a day and clear it; skipped checks cost more later (see the Missed issues table in `docs/testing/app-quality-rules.md`) |
| Client decisions change mid-build | A new requirement change arrives | Log it in `docs/requirements/requirement-changes.md`, estimate it, and agree what it replaces before starting |

## What to finish last when a day runs long

Nothing on this list is dropped: every item is finished first thing the next working day (a Friday's on the following Monday), and everything is built by Day 30. When a day runs long, these are the parts left for last that day and finished first thing the next working day, in this order:

1. Launch Offer admin tools (the rule itself first)
2. Admin Analytics charts (the figures and the ten launch numbers first)
3. Two-step sign-in for customers and providers
4. Add-on tax codes
5. Unpaid extra work and travel claim reports
6. Website pages admin editor. The seeded wording is unpublished drafts with no pictures, and `/categories` and the category and service pages show only published pages (activating a category needs a published primary page too). Until the editor is finished, publish each seeded page once through `POST /admin/categories/:id/pages/:pageId/publish`, with a picture uploaded through `POST /files` (purpose `category_image`), by a one-off script or a bare admin button
7. The automatic first-booking discount (typed Bachi codes first)
8. New-message emails (the bell first)

Always first: snapshots, the ledger, refunds, payout holds, contact hiding, the audit log, legal acceptance, server-side pagination and filtering.

## Where every detail lives

| Need | Read |
|---|---|
| The approved product, in plain words | `docs/specification.md` |
| Every table and relation | `docs/erd.md` |
| Requirements by area | `docs/requirements/00-…` to `14-…` |
| Every client change after approval | `docs/requirements/requirement-changes.md` |
| Plan order and traceability | `docs/plans/00-implementation-plan-index.md` |
| The eight original plans | `docs/plans/01-…` to `08-…` |
| Feature designs | `docs/superpowers/specs/` (named in each day of the week files) |
| What admins can do | `docs/admin-capabilities.md` |
| Backend conventions | `backend/CLAUDE.md` |
| Website and admin conventions | `web-app/CLAUDE.md`, `admin/CLAUDE.md` |
| Staging deploy | `docs/deployment.md`; `backend/Dockerfile` (Node 22), `backend/docker-compose.yml`, `backend/deploy/` (`infra/` is production only, out of scope) |
| Brand files | `docs/assets/brand/`, `docs/design-system/` |
| Screen designs | `docs/screens/` |
| Stripe notes | `docs/stripe/`, `docs/operations/stripe-1099k-setup.md` |
| Legal texts | `docs/legal/`, `backend/src/database/seeds/legal/` |
| Past test runs and found issues | `docs/testing/` |
| App quality rules, the Missed issues table, and the running Not tested list | `docs/testing/app-quality-rules.md` and `docs/testing/not-tested.md` (handed over by the owner on day 1) |
