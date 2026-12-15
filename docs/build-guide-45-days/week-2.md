# Week 2 (days 6–10): catalog and provider onboarding

**Goal:** admins build categories and their forms without a developer; a provider builds a full listing from the dashboard checklist and submits it; an admin approves it and the provider appears publicly.

**Milestone M1 (Friday 25 December, Day 10):** on staging, a new provider signs up, completes profile, packages, area & availability, ID check and insurance, submits, gets "request changes", revises, and is approved; their public page shows the approved listing.

---

## Day 6 (Mon 21 Dec): cities, addresses, account settings, two-step sign-in for members

**Read first:** `specs/2026-10-15-markets-and-work-locations`, `specs/2026-10-28-city-areas-by-county`, `specs/2026-10-12-saved-address-maps`, `backend/CLAUDE.md` Account lifecycle, `specs/2026-11-10-member-two-step-sign-in`.

**Build**
- `markets`: cities with status Live, Coming soon or Hidden, a centre and reach, and optional `areas` (counties or towns). With areas, an address belongs to a city only when Google Geocoding (server key) places it in one of them.
- Insert five cities in a migration (the repo has no city seed command), so every fresh database has them after `migration:run`:
  - New York City: Live; New York, Kings, Queens, Bronx and Richmond counties
  - The Hamptons: Live; the towns of Southampton and East Hampton
  - Martha's Vineyard: Coming soon; Dukes County
  - Nantucket: Coming soon; Nantucket County
  - Palm Beach (`palm-beach`): Hidden; Palm Beach County, kept so an admin can set it Live later
- `saved_addresses`: the city is chosen first, then Google Places limited to that city; refused outside a Live city.
- `notifications`: the user notices table (unique per user and `sourceKey`) and `NotificationsService.create(input, manager)`, written inside the caller's transaction, so a repeat writes nothing. Day 9 and day 10 decisions write their notices from now on. The bell (its "Read All Notifications" side drawer lists every notice) and live updates come on day 15; there is no separate notices page.
- Account routes: `PATCH /users/me` (name, phone in E.164, `avatarFileId` of an uploaded `profile_image`; the old photo is soft-deleted), `GET /users/me/obligations`, `POST /users/me/deactivate` (password; nothing deleted, every session ended; 409 with the `obligations` list while any `AccountObligationsService` check reports one; no module registers a check yet, Day 13 adds the bookings one).
- Account settings pages, one per role, tab in `?tab=`:
  - Customer `/account`: Profile, Payment, Notifications, Terms You've Accepted
  - Provider `/pro/settings`: Profile, Security, Payment, Notifications, Terms You've Accepted
  - Customer Profile tab: name, phone, photo (`PATCH /users/me`, `avatarFileId`), change password, saved addresses, Danger Zone
  - Provider Profile tab: name, phone and photo today (`PATCH /users/me`); Day 8 adds its profile details section. Provider Security tab: change password and Danger Zone (providers have no saved addresses; they use work locations)
  - Danger Zone: Sign Out of All Devices; Deactivate (password, `POST /users/me/deactivate`, 409 listing open obligations; later modules add checks through `AccountObligationsService.register`)
  - Older paths (`/account/profile`, `/account/payment`, `/pro/settings/security` and the like) only redirect to their tab. Later days fill Payment (days 18–19) and Notifications (day 13).
- Admin: Markets screen (status, centre and reach of 1–30 miles, areas). Adding or changing a city is elevated-only (`POST` and `PATCH /admin/markets`, audited); standard admins only read it. The warning with a city's unfinished bookings and open quotes (`GET /admin/markets/:id/activity`) comes on Day 14. Fees & limits page shell.
- Website acceptance records: `GET /legal/acceptances` (10 a page, newest first, `{ data, meta }`), `/legal/acceptances/status` and `/legal/acceptances/:id`. Build the list component (each version accepted, when and in what context) and the detail pages `/account/documents/[id]` and `/pro/settings/documents/[id]`, which show the exact version. Today's Settings pages put the list into Settings as its Terms You've Accepted tab; `/account/documents` and `/pro/settings/documents` then redirect to that tab.
- `two-factor` for customers and providers (optional; admins' required two-step was built on Day 4 on the same `user_two_factor` table):
  - Turned on from Settings (customers' Profile Settings, providers' Security) with an authenticator app.
  - Ten single-use backup codes; new codes and turn off with a code.
  - An elevated admin turns it off for someone who lost their phone and codes (`POST /admin/users/:id/two-factor/reset`, reason, signed out everywhere, emailed). Its button ("Turn off two-step sign-in", elevated, shown only while it is on) goes in the customer account page's header with the other account buttons (Day 26), and on the provider's Actions tab, which Day 26 adds to the provider page started on Day 10; until then an elevated admin uses the route.

**Done when**
- [ ] An address outside every Live city is refused, on the server, with a clear message
- [ ] A Coming soon city shows but takes no new address
- [ ] The same notice written twice with one `sourceKey` leaves one row
- [ ] Deactivate asks for the password and signs out every browser
- [ ] Deactivate answers 409 with an `obligations` list when a check reports one (no module registers a check yet; Day 13 adds the bookings one)
- [ ] Losing a phone and backup codes is recoverable only through an elevated admin

---

## Day 7 (Tue 22 Dec): categories, the form engine, the Google checks watch

**Read first:** `specs/2026-10-12-category-package-booking-forms`, `docs/plans/2026-10-02-category-schema-design.md`, `specs/2026-10-07-category-field-hierarchy`, `specs/2026-10-12-website-pages`, `specs/2026-12-09-google-checks-alert`.

**Build**
- `categories`, `forms`, `package-forms`: each category has three versioned forms: profile (subcategories, sections, questions), package and booking. Each publish is immutable; stored answers carry the `formVersion` they answered.
- Question types (`FormFieldType`): text, long text, number, single choice, multi-choice, yes/no, date, tags, photos, document upload and agreement tick box. Photos, document upload and agreement go on profile forms only; package, booking and insurance forms take the rest.
- Each question has required and retired flags, hint, placeholder, unit, `min`/`max` (number bounds, text length or item count), `atLeast` (a number question it cannot be lower than) and half width. It can be public on the profile (`isPublic`, optional `publicLabel`) and a search filter (`filterable`, single choice, multi-choice and yes/no only; Day 11's search filters read it).
- A profile form's subcategory can be `optional`: the provider ticks whether they offer it ("I offer Hibachi"), and its questions, the Hibachi open-flame agreement included, are asked only then.
- Each category's package form has settings `{ pricingModels, defaultModel }`: which of per guest, hourly and flat its providers may pick, and which is preselected. The provider's package form shows only those.
- Fixed package fields stay in code (`package-forms/constants/`): service, name, summary, pricing type (per guest, hourly, flat) and price, minimum and maximum guests, minimum hours, minimum spend, What's included, paid add-ons, Chef food supply, Accept my promo codes, Published. Package photos stay off (`PACKAGE_GALLERY_ENABLED = false`). Travel is not a package field: it is priced per provider (day 8).
- Category settings: requires insurance (`requires_insurance`, on for all five launch categories), involves alcohol, asks about allergies and diets, its Stripe tax code (`tax_code`) and `groceries_tax_code` (Chef). Elevated admins activate or deactivate a category (deactivate needs a reason of 10+ characters).
- Activate, deactivate and delete are all refused with 409 `category_provider_linked` while any provider is linked: a live profile, a sign-up draft, a pending application or a live package (`assertUnlinkedCategory`). Activation also needs a published primary page, a profile form that passes the publish rule, and a tax code once sales tax is on (409 `tax_code_required`). `seed:categories` creates the five categories active.
- `seed:categories`: Chef (with Hibachi as a service style), DJ, Bartender, Photographer, Waitstaff, with their launch questions and unpublished page wording.
- Admin: Categories (Overview, Fields, History), Packages › Forms, Bookings › Form, Website pages (category and service pages, 10 a page, publish once a picture is added).
- Website: `/categories` and `/categories/[slug]` reading published pages.
- Google checks watch: a refusal, or three slow failures in 10 minutes (counted in Redis), calls Day 2's `AdminNotificationsService.notifySafely` (urgent) and emails every admin once per outage, again daily while it lasts; a second alert when it works again. It covers the address check (Geocoding, since Day 6) and the driving distance (Day 12).
- Admin: Emails screen over `email_log`.

**Done when**
- [ ] An elevated admin adds a question to Chef and publishes; `GET /categories/chef/forms/profile` returns it at once, without a deploy, and `GET /categories/chef/forms/profile/versions/<old>` still returns the old version unchanged
- [ ] A standard admin cannot edit categories
- [ ] With Google's address check refusing requests, one urgent `google_checks_failing` row is stored in `admin_notifications` and every admin gets one email for the outage; a `google_checks_working` row follows when it works again (the bell shows these from Day 16)
- [ ] The Emails screen lists every email sent so far from `email_log`, and every email kind built up to today shows a small label above its title that names its own topic. Each later day that adds an email kind checks its label the same way

---

## Day 8 (Wed 23 Dec): provider listing and the admin's lists

**Read first:** `docs/provider/2026-10-02-dashboard-onboarding-design.md`, `specs/2026-10-09-package-template`, `specs/2026-10-12-onboarding-package-limits`, `specs/2026-11-16-default-minimum-hours`, `specs/2026-11-23-chef-food-supply-tax`, `specs/2026-10-26-bartenders-never-supply-alcohol`, `specs/2026-10-26-provider-agreements`.

**Build**
- Before approval the provider edits only the application draft (`provider_applications.snapshot`): `GET /provider-applications/me`, `PUT me/profile | me/packages | me/availability | me/insurance`, in any order; 409 `application_already_submitted` once sent; `sectionStatus` decides each tick. The checklist's own step forms write there.
- Live-listing routes (`/provider/profile`, `/provider/packages`, `/provider/availability`) carry `@RequireApprovedProvider()` (403 `provider_not_approved`). Day 10's approval copies the draft across.
- `provider-profiles`: profile answers, name, blurb, about, photo, working hours, notice period. `/pro/settings` Profile tab gets its profile details section (name customers see, blurb, About; `PATCH /provider/profile/about`); before approval it shows the not-approved card.
- `add-ons`: one list per provider, each with up to three prices (flat, per hour, per guest). Open during setup too, since setup packages pick from it.
- `packages`: pricing type (flat, hourly, per guest), "What's included", add-ons picked from the list, "Accept my promo codes" (on by default), Chef `foodSupply` required, alcohol words refused for alcohol categories (mixers, ice, glassware allowed).
- Package limits: maximum guests (up to 999), minimum hours (0.01–168) and minimum spend, asked in setup and after approval alike; approval copies them. On hourly Bartender, Waitstaff and DJ packages, minimum hours starts at 3 (`DEFAULT_MIN_HOURS`); the provider may change it.
- Package states: Published on or off (`PATCH /provider/packages/:id/state`), archive (`DELETE /provider/packages/:id` archives; a package is never hard-deleted), restore (`POST …/restore`; restore before publishing), duplicate (`POST …/duplicate`). Every content change appends a new immutable `package_versions` row; publishing, pausing, archiving and restoring only flip the current version's `active` / `archived_at` in place (`PackageStoreProvider.switchInPlace`; the `package_version_guard()` trigger refuses any other change and any change to an older version), so an on/off switch never creates a version or trips a checkout's `package_changed`. A package taken off sale is refused for new bookings and quote offers.
- `travel` and work locations (`assertWorkLocations`):
  - One base address per city (400 `location_city_repeated`), each in a Live city; a city already saved stays allowed after it is switched off, any other is 400 `location_city_unavailable`.
  - Each location has its own travel distance; its base is no further from the city than the city's reach plus that distance (409 `base_outside_city`).
  - One set of travel prices per provider: none, flat, per mile or quote. Free miles are never more than the shortest travel distance (400 `free_miles_too_far`); flat and per mile need an amount (400 `travel_amount_missing`).
  - Pass-on costs (parking, tolls, ferry, transport), after approval only, on `/pro/travel`: `PATCH /provider/profile/travel-costs` (`@RequireApprovedProvider()`, audited `provider_profile.travel_costs_updated`) saves the whole list (at most 20) on `provider_profiles.travel_reimbursements`.
  - Each line: `id`, `type` (`parking|tolls|ferry|transportation`), `label` (1–80), `amountCents`, `marketId` (one of the provider's work-location cities), and either an area (`place` picked from Google plus `radiusMiles` 1–50) or `isDefault` (that type's default in that city).
  - `assertDeclaredCosts` refuses: an amount above Fees & limits' largest declared cost (400 `cost_over_limit`, default $500), a city not the provider's (400 `cost_city_not_yours`), a place more than the city's reach + 5 miles away (400 `cost_place_outside_city`), a second default of one type in one city (400 `cost_default_repeated`). Day 12's pricing picks from this list.
- Provider agreements and the alcohol acknowledgment, kept like Terms acceptances. Provider saves send `alcoholAcknowledgmentVersionId`, checked by `assertWording` (`backend/src/legal/helpers/legal-wording.helper.ts`): an older version is 409 `wording_changed`, none published is 503 `wording_unpublished`. Build `currentWording` / `assertWording` here; Day 12 reuses them for checkout.
- Delete Day 2's throwaway `/dev/core-check` controller: real paged, idempotent and alerting routes exist from today.
- Website `/pro/dashboard` (where a provider lands after sign-in; `/pro` itself has no page): before approval it shows the setup checklist, six rows in this order: Services & profile, Packages & pricing, Verify your identity (optional), Area & availability (work locations, travel distance, working week, notice), Insurance certificates, Payout account (optional, built day 19). Submit needs the four required rows.
- Website screens for the live listing after approval: `/pro/services`, `/pro/packages`, `/pro/add-ons`, `/pro/availability`, `/pro/travel`.
- Admin: Packages list, every provider's packages, read-only (`GET /admin/packages`), server search and filters (service, state, needs review, Food); open one with its version history.
- Admin: Add-Ons list (`/add-ons`, both tiers, read-only), every provider's add-ons from `GET /admin/add-ons`, 10 a page: server search (add-on, provider name or email) and filters for price type (flat, per hour, per guest), use (in a package / not in any) and state (Current by default, Archived, All; "All" sends no `state`). The same route with `userId` fills the provider account page's Add-ons tab (Day 26). Day 24 adds its Tax code column, filter and the elevated window (`PATCH /admin/add-ons/:id/tax-code`).
- Users (`/users`): every customer and provider account, never an admin (`GET /admin/users`: `role` customer|provider, `status`, `search` on name or email, `page`, 10 a page, all on the server; filters kept in the URL). Each row opens `/users/:id` (`GET /admin/users/:id`, with `twoFactorEnabled`). Day 10 builds the provider's page there with the tabs a review needs; Day 26 adds the remaining tabs and finishes the customer page.

**Done when**
- [ ] A bartender package naming "vodka" is refused on save, one naming "ice" is accepted
- [ ] Changing an add-on price changes it in every package that uses it
- [ ] The checklist ticks the Services & profile, Packages & pricing and Area & availability rows from the server's answer, in any order (Verify your identity and Insurance certificates tick from Day 9)
- [ ] A not-yet-approved provider calling a live-listing route gets 403 `provider_not_approved`
- [ ] Users searches and filters by role and status on the server and never lists an admin
- [ ] A question published on Day 7's form shows on the Services & profile step without a deploy, and an answer saved before a new publish still shows against its old `formVersion`

---

## Day 9 (Thu 24 Dec): identity, insurance, documents

**Read first:** `specs/2026-10-12-provider-identity-verification`, `specs/2026-10-19-insurance-forms-and-policy-versions`, `specs/2026-10-26-credential-documents`, `specs/2026-12-07-insurance-guide-and-bartender-certificates`.

**Build**
- `stripe`: the one shared Stripe client (null without a key) and `stripe_webhook_events` (`claimWebhookEvent` handles each event id once). Week 4's payment webhooks reuse both.
- If `STRIPE_SECRET_KEY` arrives now, set `PAYMENTS_PROVIDER=test`: the secret key alone turns payments on. Cards and payout readiness stay on the test adapter until day 18 on the local machine and day 19 on staging.
- `identity`: Stripe Identity (ID + live selfie), result read back on `POST /webhooks/stripe/identity` (`STRIPE_IDENTITY_WEBHOOK_SECRET`, `@SkipAllThrottles()`). Keep only the result and the name on the ID.
- ID consent: before each try the provider ticks the published ID Check Consent (unticked each time). `POST /provider/identity/attempts` takes `consentAccepted` and `consentVersionId`, saved as a `terms_acceptances` row (context `identity_check`). With no published version, ID checks are not open.
- Three failed tries, then an admin allows one more with a reason (10–500).
- Manual mode (`identityProvider = 'fake'`): when `IDENTITY_PROVIDER=fake`, or when `IDENTITY_PROVIDER` is unset and `STRIPE_SECRET_KEY` and `STRIPE_IDENTITY_WEBHOOK_SECRET` are not both set; `IDENTITY_PROVIDER=stripe` forces Stripe. In manual mode no Stripe page opens: the provider requests verification and an admin uses Mark verified / Mark not verified (`POST /admin/identity/providers/:userId/review`, reason 10–500, audited `identity.manual_review`, also allowed in Stripe mode). `POST /dev/identity/:verdict` applies a result only while test tools are on.
- `insurance`: an insurance form per category (starts with insurer, policy number, start and end date, all ordinary questions) and insurance rules (cover types with minimum amounts, proof, warning days 0–365), both versioned with "Providers must update".
- Policies: one service each (`categoryId`; a real policy covering two services is sent twice), one amount per cover type, recording the insurance form and rules versions the provider saw. Edit sends a new version: a waiting or sent-back one is replaced at once, an approved one once the new one is approved and started.
- Admin review (elevated admins only, `POST /admin/insurance/policies/:id/review` with `action` (`approve`, `reject`, `request_changes`, `revoke`) and `expectedReviewVersion`; the queue reads `GET /admin/insurance/policies` and `…/:id`, the proof file `…/:id/proof`): approve, reject, request changes (reason) or revoke an approved one. An expired policy cannot be sent or approved.
- `credentials`: document-upload answers become `provider_credentials` rows (`pending | approved | rejected | replaced`) reviewed one by one; a required one not approved hides that service (`credential_holds`).
  - A new upload from a live provider is reviewed again; the approved one keeps counting until the new one is approved (then it becomes `replaced`), so the service is never hidden while the update waits. The provider sees "Approved, a new one is waiting".
  - A second upload for the same question marks the one still waiting `replaced` at once.
- Every decision above writes the provider's notice in its own transaction (day 6's `NotificationsService`).
- Website: `/pro/insurance` (insurance policies per service); "Document upload" questions inside each service's questions on `/pro/services` (status per upload, send-back reason); the public `/provider/insurance-guide`. `/pro/settings/documents` is not this: it only redirects to Terms You've Accepted. `/pro/settings/insurance` only redirects old links to `/pro/insurance`.
- Insurance partner and guide (requirement change 76): suggestions only, any licensed insurer's policy is uploaded and reviewed as usual. The partner link is fixed in code (`EXTERNAL_LINKS.INSURANCE_PARTNER` = `https://partners.insurancecanopy.com/bachi`, no setting). The wording lives in `web-app/app/_shared/lib/constants/insuranceGuide.ts` (`PARTNER_POLICIES` per service: DJs, bartenders, photographers per-event or annual; chefs the annual Food & Concessions policy only; waitstaff through Thimble; `ADDITIONAL_INSURED`), shared by the guide page (partner band, own-insurer checklist, Thimble steps, waitstaff alcohol rule, per-event certificates approved 12 hours before the event), the partner note and per-service cards on `/pro/insurance`, and the checklist's insurance step.
- Admin: the category's Insurance tab (form and rules), Insurance reviews and Documents queues. The identity admin routes are built today; their card goes on Day 10's provider page.

**Done when**
- [ ] A policy sent back shows the reason to the provider; a new version replaces it
- [ ] The ID check never blocks setup or submission
- [ ] Without Identity keys, `POST /admin/identity/providers/:userId/review` (Mark verified) passes the provider's ID check
- [ ] A Stripe Identity event delivered twice is handled once
- [ ] The checklist's Verify your identity and Insurance certificates rows tick from the server's answer (insurance is `paperworkComplete`, the policies' own answer)

**If behind:** the public `/provider/insurance-guide` page is finished first thing on Day 10. (Insurance expiry warnings and the bartender certificate timers are built on Day 11.)

---

## Day 10 (Fri 25 Dec): application review, bartender certificates, public listing

**Read first:** `specs/2026-10-08-application-review-feedback`, `docs/requirements/02-provider-onboarding.md`, `specs/2026-12-07-insurance-guide-and-bartender-certificates` (bartender certificates), `specs/2026-10-12-category-package-booking-forms` (form versions for approved providers), `specs/2026-12-07-insurance-guide-and-bartender-certificates` (waitstaff).

**Build**
- `provider-applications`: submit for review, admin approve, reject (reason) or request changes (sections + reason); the provider revises into a new draft that keeps earlier cycles and must re-save each flagged section.
- Approval (`POST /admin/provider-applications/:id/approve`, optional `note` and `insurancePolicyIds`), in one transaction:
  - copies the listing onto the profile and live packages
  - approves the pending insurance policies the listing needs (the server's list; `insurancePolicyIds` must match it exactly, 409 `insurance_changed`; when any policy needs approving, only an elevated admin may approve, 403) and the documents sent with the listing
  - needs a written note when the ID check has not passed, or passed under another name (422 `identity_reason_required`, recorded as `approvedWithoutIdentity`)
- Bartender certificates: on the Bartender profile form the choice question "Alcohol-service certification (TIPS or equivalent)" (`profile_alcohol_cert`) loses "Working toward one", and two required questions are added: a Document upload "TIPS or equivalent certificate" (`profile_alcohol_certificate`) and a date "Certificate expiry date" keyed `<document key>_expires_on` (`profile_alcohol_certificate_expires_on`); the date is stored on the upload (`provider_credentials.expires_on`). Uploaded in the service's questions on `/pro/services` and the checklist's profile step, approved in Document reviews before the bartender can be booked. An upload past its date can't be sent or approved and stops counting, so the service is hidden (`credential_holds`). Bartenders already live are hidden until approved, and told.
- `assertDocumentsCurrent` (credentials): any required document missing, unapproved or past its date answers 409 `credential_required`. Enforced on accept (Day 13) and on replacements (Day 21).
- Application emails (submitted, approved, rejected, changes requested) through the week 1 transport; each decision also writes the provider's notice.
- Admin: Providers list and the provider account page at `/users/:id`, which is also the application review screen (`/providers/:id`, the link in the new-application email, opens the same page on that application). Today it has the tabs a review needs: Overview, Profile, Services, Packages, Area & availability, Identity (Day 9's card: Mark verified / Mark not verified, Allow another try), Insurance, Documents and Applications. Day 26 adds the rest (Add-ons, Promo codes, Money, Bookings, Flags, Terms accepted, Actions).
- The provider page's Insurance tab (`GET /admin/providers/:userId/insurance`): a Coverage card per offered service (covered today or not, and why); the provider's policies, 10 a page from `GET /admin/providers/:userId/insurance/policies`, each opened to check its proof and approve or reject it; and a "Check a date" box: pick an event date and `GET /admin/providers/:userId/insurance/eligibility?category=&eventDate=` answers for each service whether an approved policy covers that day, naming the covering policies.
- Admin: Application as sent (`/providers/:id/as-sent`, `:id` is the application): read-only, one application exactly as submitted, tabs Profile · Service answers · Packages · Availability · Insurance (the policies sent with it), its decision summary, and "not provided" for a section never saved. Each row of the Applications tab (Reference, status, Latest tag) opens it, so earlier cycles stay readable after a revision.
- Website (provider): Submit for Review from the checklist; "Your Application" at `/pro/settings/application` (not yet sent, with the team, changes requested with flagged sections and reason, rejected with reason, approved; earlier cycles listed); flagged sections marked until saved again, Resubmit only then; the not-approved card on the dashboard.
- Website: public `/providers/[slug]` page showing the approved profile and packages.
- Waitstaff serve food only: profiles offering waitstaff show the host note ("Waitstaff serve food only unless their profile says they're approved to serve drinks. To have drinks served, book a bartender."); "Beverage service" and the package choice "Cocktail service" are gone.
- Form versions for approved providers: publishing a category's profile form writes a "Service Version Update Available" notice to each approved provider offering it, in the publish transaction (`sourceKey` `category:<id>:profile:<version>`); `/pro/services` offers View new version. A package saved on an older package form shows Review; editing it moves it to the current form. Publishing a package or booking form never asks for a profile update.
- Package form publish: refused before anything is written if it would break a published service page (`assertPublishedStyleDependencies`); otherwise it writes a "Package Form Updated" notice to every provider with a non-archived package in the category, in the publish transaction (`sourceKey` `package-form:<categoryId>:<version>`, "The <category> package form changed. Review what changed and update your packages."). A package save that sends an older `formVersion` gets 409 `package_form_changed`.
- Deploy and demo M1.

**Done when**
- [ ] The full M1 walk-through passes on staging as a brand-new provider
- [ ] A provider who left sign-up half-way shows as unfinished in the admin list, never as a blank name
- [ ] Every email in the flow is received and logged
- [ ] After approval, ticking "Providers must update" on that provider's service hides the service until a new policy is approved
- [ ] A bartender's certificate needs its expiry date and waits for an admin's approval; the provider sees its status beside the upload on `/pro/services`
- [ ] Publishing Chef's profile form notifies an approved chef, who can move to the new version

**If behind:** the M1 walk-through comes first. Unpublished pages never reach `/categories`, and a category can't be activated without a published primary page, so before the walk-through publish each seeded page once with a picture: upload it through `POST /files` (purpose `category_image`) and publish with `POST /admin/categories/:id/pages/:pageId/publish` (elevated), from the Website pages screen (day 7) or, if that screen is still being finished, a one-off script.
