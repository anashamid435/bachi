# 02. Setup and house rules

## Tech stack

| Part | Choice |
|---|---|
| Backend | NestJS 12 (Express), TypeScript 6, TypeORM 1 with PostgreSQL, migrations only (`synchronize` off), class-validator, Joi for env, Swagger in development only |
| Background work | Redis with BullMQ 6 (ioredis 5.x). Locally and on staging one backend process serves HTTP and runs every queue (`APP_ROLE` unset or `all`). `src/worker.ts` and `APP_ROLE=api|worker` exist only for production's split (out of scope) |
| Live updates | Socket.IO, shared through Redis (`RedisRealtimeBus`) |
| Website | Next.js 16, React 19, TypeScript 6, Tailwind 4 + SCSS modules, Redux Toolkit + redux-persist, TanStack Query 5, Formik + Yup, axios, next-themes |
| Admin | React 19 + Vite 8, TypeScript 6, React Router 8, Tailwind 4 + SCSS modules, Redux Toolkit + redux-persist, TanStack Query 5, Formik + Yup, axios |
| Email | Postmark over SMTP, EJS templates, every email logged |
| Files | Private S3 bucket, signed links |
| Hosting | Staging only: Docker on Ubuntu + GitHub Actions, admin and website on Vercel (production on AWS is out of scope for this guide) |
| Node | 22 (`backend/Dockerfile` uses `node:22-bookworm-slim`; both deploy workflows use 22) |

## Repository layout

```
bachi/         npm workspaces root (package.json lists the five workspaces)
  backend/     NestJS API and queues; Dockerfile, docker-compose.yml (local Postgres + Redis),
               deploy/ (compose.staging.yml, deploy.sh, nginx.example.conf)
  web-app/     Next.js website (customer, provider under /pro, public pages)
  admin/       React + Vite admin panel
  packages/
    quote-pricing/  @bachi/quote-pricing: pricing, add-on and travel prices, event window, limits (backend and website)
    category-ui/    @bachi/category-ui: category visuals (website and admin)
  docs/        specification, ERD, requirements, plans, specs
  infra/       production only (out of scope)
  .github/     deploy-staging.yml (deploy-production.yml is out of scope)
```

## Accounts and keys to request on day 1

Ask the project owner for these on the first morning. Most take a day or more to arrive, and nothing waits for them: every outside service has a test stand-in until its key arrives.

| Service | What it is for | Needed by |
|---|---|---|
| GitHub repository access | Code, CI | Day 1 |
| Postmark server token and a verified sender domain | Sign-up codes, every email | Day 3 (codes are logged to the console until then) |
| A staging Ubuntu server and an S3 bucket | Files, staging | Day 4 |
| Google Cloud project: Places, Geocoding, Routes keys (browser and server) | Addresses, city areas, travel distance | Day 6 |
| Stripe test account with Connect, Identity and Tax turned on | Identity check, cards, payouts, tax | Day 9 (Identity), Day 18 (cards) |
| Cloudflare Turnstile site and secret keys | Are-you-human check on sign-in pages | Day 5 (off until set) |
| GA4 measurement id, PostHog key | Website analytics after cookie consent | Day 11 |
| Legal text from the attorney, tax codes from the CPA | Legal seeder, Stripe Tax codes | Day 5 and Day 20 (placeholders until then) |

When the Stripe key arrives early (Day 9, for Identity), keep everything else on the test adapter:

- Set `STRIPE_SECRET_KEY` and `STRIPE_IDENTITY_WEBHOOK_SECRET` (`IDENTITY_PROVIDER=stripe`) for the identity check.
- Also set `PAYMENTS_PROVIDER=test`. The secret key alone switches payments to Stripe, and then search and booking refuse every provider whose payout account isn't ready (409 `provider_payouts_not_ready`). On the test adapter every provider counts as ready.
- Remove `PAYMENTS_PROVIDER=test` on the local machine on Day 18, the Stripe cards day; until Day 19 builds payout accounts, set `provider_profiles.payout_ready` to true by hand on the local test provider so search and booking still list it. Remove it on staging on Day 19, once payout accounts exist. Each Stripe webhook has its own secret: `STRIPE_WEBHOOK_SECRET` (`/webhooks/stripe/payments`), `STRIPE_ACCOUNTS_WEBHOOK_SECRET` (`/webhooks/stripe/accounts`), `STRIPE_CONNECT_WEBHOOK_SECRET` (`/webhooks/stripe/connect`), `STRIPE_IDENTITY_WEBHOOK_SECRET` (`/webhooks/stripe/identity`).

## House rules (from the project's CLAUDE.md files)

1. **Pagination is always on the server, 10 at a time.** Tables use page numbers (`page`, `limit=10`, the API returns `total`). Lists and card grids use a Load More button. Exceptions: the admin bell loads the next 10 on scroll; the city list (`GET /markets`) loads whole.
2. **Search, filters and sorting are always on the server.** Every search box, filter, tab and sort sends a query parameter; the database matches and orders. Changing any of them goes back to page 1.
3. **No function over 300–350 lines; no service file over 350–400 lines.** Split into one provider per action (`cancel-booking.provider.ts`).
4. **No automated tests.** The project owner tests by hand. Do not add unit, end-to-end or browser tests, and do not put test steps in plans. Hand checks follow the quality rules below.
5. **Every schema change is a migration.** Never `synchronize`. UUIDs default to `gen_random_uuid()`.
6. **Events after commit.** Domain events are declared in the registry with a version and a Joi schema, carry ids and enums only (no names, emails or free text), and are published after the transaction commits.
7. **Every write is audited**: succeeded, refused (with the message shown) or failed, with safe details only (never passwords, codes, names, addresses or free text).
8. **Keep docs current.** Plans go to `docs/plans/YYYY-MM-DD-topic.md`, designs to `docs/superpowers/specs/`, requirements to `docs/requirements/`, and the ERD in `docs/erd.md` changes with every migration.
9. **Work in this order for every feature**: brainstorm, design, plan, scaffold, build, hand test, review, deploy.
10. **Screen data is never cached** (owner): in both apps TanStack Query keeps `staleTime: 0` and `gcTime: 0` and refetches on every mount and window focus; never add a `staleTime`/`gcTime`. Website server fetches use `cache: 'no-store'`, and the website's axios has no `timeout` (uploads included).
11. **Shared screen parts** (`web-app/CLAUDE.md` and `admin/CLAUDE.md` Critical Rules): dropdowns and suggestion lists float, portalled to `document.body`, in both apps. On the website every failed load uses `LoadFailure`, every load `PageLoader`, and a name inside a title-cased button or title is wrapped in `AsWritten` (or the title's `titleAsWritten`).

## The daily routine

| Time | What |
|---|---|
| First 30 minutes | Read the day's "Read first" spec, write the day's checklist from its "Done when" list |
| Morning | Backend: migration, entities, providers, controller, seed data |
| Afternoon | Website screens, then admin screens, wired to the real API |
| Last hour | Hand-check every "Done when" line, write what is left into `docs/testing/not-tested.md`, commit, push |
| Last working day of the week, last 2 hours | Deploy to staging, 30-minute demo to the project owner, plan next week. Every week the demo is on Friday: Days 5, 10, 15, 20, 25 and 30 (M5). Week 7's final demo is on Day 33 (Wednesday 27 January) |
| Weekends | Off. Every weekday is a working day, 25 December and 1 January included |

## Definition of done for every screen

A screen is done only when every line below has been run by hand and marked Passed, Failed or Not tested. Reading the code counts as Not tested. The full list, with its "Missed issues" table, is the app quality rules file the project owner hands over on day 1 together with the current `not-tested.md`. Keep both in the repository at `docs/testing/app-quality-rules.md` and `docs/testing/not-tested.md`. The short version:

- [ ] Every menu, dropdown and calendar closes from a tap anywhere outside it, and nothing covers its choices
- [ ] Search typed one letter at a time on a slowed connection: no flashing, no lost letters, old results stay until new ones arrive
- [ ] Loading, empty, error (with Try Again) and "no results" each look different
- [ ] A failed send keeps the form, what was typed and the reason on screen
- [ ] Save waits for uploads; a form that edits saved data keeps Save grey until something changes
- [ ] Back, browser back and the on-screen arrow all go to the same place; a finished flow can't be walked back into
- [ ] Coming back to a tab or page loads fresh data
- [ ] Dates people look back on show the year; times show the time zone; amounts over 1,000 show commas
- [ ] Names show exactly as typed; nothing is cut on a 360-pixel-wide screen with large text
- [ ] Every cancel, send or remove button asks first, saying what changes and who is told
- [ ] The same amount reads the same on every page, list, report, email and CSV
- [ ] The browser console and the server log show no errors after the run
