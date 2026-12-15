# 01. Product and architecture

Bachi is a marketplace where people planning events book chefs, DJs, bartenders, photographers and waitstaff, pay through Bachi, and Bachi pays the provider after the event, keeping a commission.

## The three kinds of users

| User | What they do | Where |
|---|---|---|
| Customer | Signs up (18+), searches, books a package or asks for a custom quote, pays, messages, cancels or changes, reports problems, tips, reviews | Website (Next.js) |
| Provider | Signs up, builds a listing from a dashboard checklist (Services & profile, Packages & pricing, Verify your identity, Area & availability, Insurance certificates, Payout account; identity and payout are optional for submitting), gets approved, accepts requests, works the event, gets paid | Website, under `/pro` |
| Admin (standard or elevated) | Approves providers, reviews insurance and documents, runs every queue, decides disputes, refunds, releases holds, changes every setting, reads reports and analytics | Admin panel (React + Vite) |

Elevated admins alone can refund $1,000 or more in one action, adjust a provider balance by $500 or more, override or release payouts, and edit categories and legal documents.

## The three apps and what sits behind them

```
 Website (Next.js 16)          Admin panel (React 19 + Vite)
          \                          /
           \   HTTPS + Socket.IO    /
            v                      v
        Backend API (NestJS 12, Node 22: HTTP, BullMQ jobs and timers in one process)
          |        |         |
   PostgreSQL    Redis     S3 (private files)
                (cache, queues, live updates)

 Outside services: Stripe (payments, Connect payouts, Identity, Tax), Postmark (email over SMTP),
 Google (Places, Geocoding, Routes), Cloudflare Turnstile, GA4 and PostHog (after cookie consent)
```

Local and staging run the backend as one process (`APP_ROLE` unset or `all`). The separate API and worker processes (`APP_ROLE=api` / `worker`, `dist/worker.js`) are production only, and production is out of scope for this guide.

The repository is an npm workspaces root: `web-app`, `backend`, `admin`, plus two shared packages, `packages/quote-pricing` and `packages/category-ui`. Staging's Docker and deploy files live in `backend/` (`Dockerfile`, `docker-compose.yml`, `deploy/`). `infra/` holds only production files.

## Modules, in the order they are built

Each row is one backend module (`backend/src/<module>`) plus its screens. The week column says when it is built.

| Week | Module | One line |
|---|---|---|
| 1 | `config`, `common`, `database`, `redis`, `queue`, `events`, `throttle` | Settings, errors, pagination, logging, `Idempotency-Key` retries (`mutation_keys`), cache, background jobs, typed domain events |
| 1 | `users`, `auths`, `mails`, `files` | Sign-up with email code, sessions, password reset, email, private uploads |
| 1 | `admin`, `audit`, `legal`, `two-factor`, `admin-notifications`, `settings` | Admin accounts and tiers, required two-step sign-in for admins, the admin's own account page, admin alerts stored (`notify` only, no UI yet), versioned platform settings, every write recorded, versioned legal documents and acceptances, the takeover review and the account flags queue, the are-you-human check (`auths/human-check`), the Admins screen and the Postmark webhook |
| 2 | `markets`, `two-factor` (members) | Cities (Live, Coming soon, Hidden) with counties or towns; optional two-step sign-in for customers and providers; the Google checks watch |
| 2 | `categories`, `forms`, `package-forms` | Admin-built categories and their profile, package and booking forms, each publish a version |
| 2 | `provider-profiles`, `packages`, `add-ons`, `travel` | Listing, packages, one add-on list per provider, work locations and travel prices |
| 2 | `notifications` | User notices table and `NotificationsService`, written inside the deciding transaction (the bell UI comes in week 3) |
| 2 | `stripe`, `identity`, `insurance`, `credentials`, `provider-applications` | Stripe client, webhook signature check and `stripe_webhook_events` once-only claim (first used by Identity), Stripe Identity, insurance policies, documents, application review cycles |
| 3 | `bookings`, `custom-quotes`, `dietary`, `realtime` | Requests, pricing, holds, quotes, allergy notes, the website bell with its "Read All Notifications" drawer (no separate notices page), websockets, the customer bookings switch; featured providers and cookie consent on the search day; insurance and bartender certificate expiry, change of email, email preferences, holding bartending bookings for approval |
| 4 | `payments`, `promos`, `tax`, `risk`, `reviews`, `launch-offer` | The admin bell and page over stored alerts, reviews, the commission-free launch spots, cards, holds and charges, Connect accounts, risk flags, promo codes, sales tax, the first-booking discount |
| 5 | `payouts`, `messaging`, `circumvention` | Ledger, daily payouts, holds, admin money actions, no-show decisions, tips, add-on tax codes, chats with contact hiding, off-platform flags, the promo code screens |
| 6 | `admin-analytics`, `listing-checks`, `dietary` (deletion job) | The full admin panel, new-message and reminder emails, analytics tabs, contact-details check on live listing edits and the hidden-listing banner, deleting old allergy notes, per-event insurance |

## The data model in groups

The full diagram is `docs/erd.md`. The tables group like this:

| Group | Main tables |
|---|---|
| Accounts | `users`, `auth` (password hash, one row per user; email stays on `users`), `user_sessions`, `email_verification_tokens`, `password_reset_tokens`, `email_change_tokens`, `email_change_undos`, `user_two_factor`, `account_flags`, `notification_preferences`, `mutation_keys` |
| Legal and audit | `legal_documents`, `legal_document_versions`, `terms_acceptances`, `audit_log`, `analytics_events` |
| Cities and settings | `markets`, `saved_addresses`, `platform_settings_versions`, `travel_distances` |
| Categories and forms | `service_categories`, `category_forms`, `form_versions`, `form_sections`, `form_fields`, `form_field_options`, `form_subcategories`, `form_drafts`, `category_pages` |
| Providers | `provider_profiles`, `provider_locations`, `service_packages`, `package_versions`, `provider_add_ons`, `provider_applications`, `identity_verifications`, `provider_credentials`, `credential_holds`, `provider_agreement_acceptances`, `provider_alcohol_acknowledgments` |
| Insurance | `insurance_configurations`, `insurance_configuration_versions`, `insurance_policies`, `insurance_policy_reviews` |
| Bookings | `bookings`, `booking_lines`, `booking_state_history`, `booking_events`, `booking_activity`, `booking_changes`, `booking_reports`, `booking_allocations`, `booking_replacement_offers`, `provider_cancellations`, `booking_alcohol_confirmations`, `booking_cost_reviews` (Pass-on costs queue: one per booking, outcome fine or queried), `dietary_notes` |
| Quotes | `custom_quote_requests`, `custom_quote_offers`, `custom_quote_revisions`, `custom_quote_events`, `custom_quote_drafts` |
| Money in | `payment_customers`, `payment_holds`, `booking_payments`, `booking_money_entries`, `booking_refunds`, `booking_tips`, `booking_tax_transactions`, `card_attempts`, `card_fingerprints`, `stripe_webhook_events` |
| Money out | `provider_ledger_entries`, `provider_payouts`, `provider_bank_payouts`, `payout_holds` |
| Promos and launch | `promo_codes`, `promo_redemptions`, `promo_customer_overrides`, `first_booking_claims`, `launch_offer`, `launch_offer_markets`, `launch_offer_spots`, `launch_offer_uses` |
| Trust | `booking_disputes`, `booking_chargebacks`, `risk_flags`, `message_flags`, `circumvention_phrases`, `listing_changes`, `booking_reviews` |
| Messages and email | `conversations`, `messages`, `message_attachments`, `conversation_reads`, `message_email_marks`, `notifications`, `admin_notifications`, `admin_notification_reads`, `email_log` |
| Files | `file_objects`, `retained_file_references` |

## Rules that shape the whole design

- **Snapshots.** A booking freezes its prices, fees, deadlines, tax setting and terms at the moment it is made (`bookings.snapshot`). Later changes to a package, a setting or a legal document never rewrite an earlier booking.
- **Money is append-only.** Every charge and refund is one `booking_money_entries` row, and every amount a provider earns or owes is one signed `provider_ledger_entries` row, written in the same database transaction that caused it.
- **Jobs are safe to run twice.** Webhooks, queue jobs and timers are idempotent; hourly sweeps catch anything a timer missed.
- **The server decides.** Prices, permissions, deadlines and refusals are computed on the server. The browser only shows them.
- **Notices from the start.** Admin alerts (`admin_notifications`, `AdminNotificationsService.notify`, `notifySafely` from webhooks and jobs) exist from day 2, and user notices (`notifications`, `NotificationsService`, one per user and `sourceKey`) from day 6. Every later day writes its notice in the same transaction as its decision. Day 15 adds the website bell and day 16 the admin bell, over rows that already exist.
- **Admins can always override.** Every automatic step has a manual admin action, with a reason, recorded in the audit log.
- **One provider per checkout in V1.** The booking model keeps an event grouping for a V2 multi-provider checkout, but V1 never builds it.
