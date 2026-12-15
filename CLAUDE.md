# bachi

## Tech Stack

- **Web app (frontend)**: Next.js — see `web-app/CLAUDE.md`
- **Backend API**: NestJS — see `backend/CLAUDE.md`
- **Admin panel (React + Vite)**: React (Vite) — see `admin/CLAUDE.md`

## Product Scope

- V1 checkout books one provider per payment; the booking model supports grouping providers under one event. Multi-provider checkout and a shared payment are V2 scope.
- V1 provider commission and customer service fee rates are admin-configurable globally. Category and provider overrides of those rates are deferred.
- Customer cancellations retain the 5% service fee at every tier. Provider cancellations refund it; commission reverses on refunded service amounts.
- Elevated admin permission applies to refunds ≥ $1,000 per action, provider balance adjustments ≥ $500 in absolute value, and every payout override or manual release.
- Admin settings cover existing configuration. New screens, report types, payment behavior, and unsupported category fields require development.
- Production hosting uses AWS. Transactional email uses Postmark over SMTP. Social login is out of scope.
- Staging: branch/environment `staging`; backend Docker + GitHub Actions on shared Ubuntu, host PostgreSQL, isolated Redis, API port 5636; admin on Vercel. Server env: `/var/www/html/bachi/api/.env`. Setup and rollback: [docs/deployment.md](docs/deployment.md).
- Staging origins: API `https://dev-bachi.upworkdeveloper.com`, web `https://bachi-wine.vercel.app`, admin `https://bachi-admin.vercel.app`.
- Admin panel inventory has 33 screens built on reusable queue and settings frameworks.
- Client-approved `docs/specification.md` and `docs/admin-capabilities.md`, plus later explicit client decisions, control `docs/requirements/`.
- `docs/erd.md` models V1 as one provider per checkout and payment. It records versioned admin settings, application decisions, media, promo controls, market tax records, and admin permission tiers.
- `docs/plans/00-implementation-plan-index.md` maps all V1 requirements to eight implementation plans in `docs/plans/`, tracks client-set development durations (3, 5, 3, 3, 3, 2, 4, 1 days; 24 plan-days total), and keeps V2 delivery outside V1.
- `docs/plans/00-implementation-plan-index.md` also maps plan tasks to M0–M6; `docs/milestones.md` retains historical estimates until the client assigns revised durations.
- `docs/plans/asana-development-import-2026-09-30.csv` is the Asana import for the 30 September start, with an Excel review copy beside it; its 26 child tasks sit under `Development` (20 numbered build tasks and six Monday reviews), include plan links, put AWS staging in the first review, and leave P20 and Review 6 undated for QA scheduling.
- Plan 1 includes initial Postmark SMTP and auth emails; Plan 2 adds application emails; Plan 6 extends the same transport for later notifications.
- Legal text is published from the admin panel as immutable versions; `npm run seed:legal` (backend) publishes the `draft-1` placeholders. Sign-up does not depend on them: its checkbox names only the published documents, sends them as `shownTerms`, and anything published later is asked for at the next sign-in. The attorney's final text is published later as new versions. The admin Legal page always lists the four built-in documents (Terms of Service, Privacy Policy, Provider Terms, Booking Terms) as tabs, even on an empty table; elevated admins also create public documents nobody accepts (`/legal/<slug>`), archive, restore and delete them (with their versions; built-ins are never deleted) — see `docs/superpowers/specs/2026-10-12-legal-documents-admin-design.md`.
- Provider sign-up is two steps (account, email code); the provider is then signed in and builds the listing from the dashboard checklist (profile, packages, availability, insurance per service), in any order, and submits it for admin review. No stage blocks sign-in; the API keeps live-listing routes to approved providers. Category questions come only from the admin field builder. Admins reject (reason) or request changes (sections + reason); the provider revises into a new draft that keeps earlier cycles, and must re-save each flagged section before resubmitting — see `docs/superpowers/specs/2026-10-08-application-review-feedback-design.md`. Stripe payout setup and public listing publication are not built yet — see `docs/provider/2026-10-02-dashboard-onboarding-design.md` (supersedes the 1 October sign-in gate).
- Provider identity (2026-10-12): Stripe Identity (government ID plus live selfie) is the checklist's third row, after packages (saving packages opens it until verified); it never blocks setup or submission and stays open in every stage. Three failed tries, then an admin allows more with a reason. Approving a provider whose check has not passed needs a written reason (422 `identity_reason_required` otherwise). Bachi keeps only the result and the name on the ID; background checks stay V2 — see `docs/superpowers/specs/2026-10-12-provider-identity-verification-design.md`.
- Service categories and their custom fields are defined in the admin panel by elevated admins; each publish of a category's form is an immutable version. `npm run seed:categories` (backend) creates the five launch categories and saves their website pages' launch wording as unpublished drafts, with no pictures (run `seed:admin` first; pages are published from the admin panel once a picture is added) — Hibachi is a Chef service style, not a category. Pricing, guest limits, add-ons, galleries, travel and availability are built-in package features, not category fields (package photos are switched off for now, 2026-10-12: `PACKAGE_GALLERY_ENABLED` in `backend/src/package-forms/constants/package-form.constants.ts` — providers are not asked for a gallery and the website shows none; add-ons have no photos) — see `docs/plans/2026-10-02-category-schema-design.md`.
- Website wording lives on the admin's Website pages screen (2026-10-12): every category page, and each service page (e.g. Hibachi under Chef, tied to a package answer), paged 10 at a time, each row showing its full website address (a link while live); the category screen keeps Overview · Fields · History (field versions only). Website pages keep no history (wording lives only on the page row; the old page-versions table was dropped 2026-10-12, `docs/plans/2026-10-12-remove-category-page-revisions.md`). The `/categories` banner is fixed wording in the web app ("{n} Ways to Bring Your Event to Life", singular for one) — not editable, removed 2026-10-12 with its storage (`docs/plans/2026-10-12-remove-services-banner.md`) — see `docs/superpowers/specs/2026-10-12-website-pages-design.md`.
- Plan 1 also owns the event registry and development S3 setup; domain plans own minimal admin controls they need, while Plan 7 consolidates them.
- Every category has three versioned forms — profile (subcategories → sections → questions), package and booking (sections → questions) — edited in the admin panel (Categories › Fields, Packages › Forms, Booking) and stored in `category_forms` / `form_*` (`backend/src/forms/`); fixed package fields are code (`backend/src/package-forms/constants/`). Everything reads the forms directly (`GET /categories/:slug/forms/:kind[/versions/:version]`, `GET /package-forms`), and stored answers carry the `formVersion` of the form they answered: profile answers the profile form's, packages and quotes the package form's. Publishing a package or booking form never asks approved providers to update their profile; editing a package moves it to the current package form. Local setup: `migration:run`, then `seed:admin`, `seed:legal`, `seed:categories` — see `docs/superpowers/specs/2026-10-12-category-package-booking-forms-design.md`.
- Custom quotes (2026-10-11): a customer sends one provider structured requirements and a complete schedule; the provider answers with a private quoted package (flat, hourly or per guest) priced by the shared `@bachi/quote-pricing` package, which the server recalculates; the customer accepts, requests changes, asks once for a renewed offer after expiry, or declines. No customer price counteroffers, no admin quote UI, in-app notifications only. Acceptance freezes the agreement and creates no booking or payment (Plan 3) — see `docs/superpowers/specs/2026-10-11-custom-quote-packages-design.md`.

## Workflow Pipeline

Follow this order for all new work:
1. Brainstorm → 2. Design → 3. Plan → 4. Scaffold → 5. Implement → 6. Test → 7. Review → 8. Deploy

See `.claude/skills/workflow-guide/` for the full process.
Complete each stage directly; do not delegate work to agents.

## Coding Standards

- **No tests** — do not write, add, update or run automated tests of any kind (unit, end-to-end, browser), and do not include test steps in plans. The project owner tests by hand. All test files were removed on 2026-10-12. This overrides every testing rule in sub-project `CLAUDE.md` files, `.claude/rules/` and skills (e.g. `create-tests`, `create-unit-tests`, TDD).

- **Function size** — no function may exceed **300–350 lines**; split large functions into smaller, focused ones (several small functions are always preferred over one big function). Follow each sub-project's `.claude/rules/` for the full standards.

## Skills

| Skill | Description |
|-------|-------------|
| create-feature | End-to-end guide for adding a feature across the stack |
| deploy | Dockerize + CI/CD setup (delegates to sub-project deployment skills) |
| add-database-entity | Create entity + API + frontend integration |
| add-authentication | Wire up auth across frontend + backend |
| create-tests | Testing strategy across the full stack |
| workflow-guide | The full pipeline process reference |


## Project Structure

- `web-app/` — Web app (frontend)
- `backend/` — Backend API
- `admin/` — Admin panel (React + Vite)
- `docs/` — All project documentation
- `.claude/skills/` — cross-cutting skills

## Documentation Rules

- **Workflow is mandatory** — always follow the workflow pipeline (brainstorm → design → plan → scaffold → implement → test → review → deploy). Do not skip stages.
- **Plans** — save all implementation plans to `docs/plans/YYYY-MM-DD-<topic>.md`
- **Requirements** — save all requirements documents to `docs/requirements/`
- **Specifications** — write a full specification in `docs/specification.md`, in plain language understandable by both clients and developers
- **ERD** — create and maintain the entity-relationship diagram in `docs/erd.md`

## CLAUDE.md Hierarchy

1. **Root `CLAUDE.md`** (this file) — global rules, workflow, documentation standards.
2. **Sub-project `CLAUDE.md`** (per-module) — stack-specific conventions, patterns, and skills.

When rules conflict, root takes precedence. Always read root first, then the relevant sub-project docs.

## Module Management

This project is scaffolded by `create-fullstack-app`. The installed modules are tracked in `fullstack.config.json`. To add more modules later (backend, web-app, admin, mobile), re-run the CLI inside this directory.

## Global Conventions

- Always read the relevant `CLAUDE.md` before working in a sub-project
- For cross-cutting work, start with `.claude/skills/create-feature/`
- **Function size** — no function may exceed **300–350 lines**; split large functions into smaller, focused ones (several small functions are always preferred over one big function)

## Sub-Project Documentation

- [Web app (frontend)](web-app/CLAUDE.md)
- [Backend API](backend/CLAUDE.md)
- [Admin panel (React + Vite)](admin/CLAUDE.md)
