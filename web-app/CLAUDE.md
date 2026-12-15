# CLAUDE.md

This is the entry point for work in this repository. Read this file first, then load only the skill file relevant to your current task.

---

## Quick Commands

```bash
npm run dev       # Dev server at localhost:3000
npm run build     # Production build
npm run start     # Start production server (run build first)
npm run lint      # ESLint check
npm run format    # Format with Prettier
```

---

## Tech Stack (at a glance)

- **Next.js 16** App Router · React 19 · TypeScript 5
- **Tailwind CSS v4** + SCSS modules (hybrid styling)
- **Redux Toolkit** + redux-persist
- **next-themes** · Formik + Yup · Axios
- **TanStack Query** — server state / data fetching. Client `QueryProvider` (`app/_shared/components/providers/QueryProvider.tsx`) wraps the app in `app/layout.tsx`. Use `useQuery`/`useMutation` (with Axios) in client components.

All shared code lives under `app/_shared/`. Use `@/app/_shared/` for all imports from shared folders.

---

## Skill Files

Load the appropriate skill file for your task. Each file is self-contained and focused.

| Task                                                                  | Skill file                                              |
| --------------------------------------------------------------------- | ------------------------------------------------------- |
| Understand project structure, add pages, configure Next.js            | `.claude/skills/architecture/SKILL.md`                  |
| Use or create UI components (Button, Modal, Input, etc.)              | `.claude/skills/components/SKILL.md`                    |
| Apply styles, work with CSS variables, Tailwind, SCSS                 | `.claude/skills/styling/SKILL.md`                       |
| Implement auth, protect routes, work with tokens/API                  | `.claude/skills/auth/SKILL.md`                          |
| Add Redux state, create slices, use hooks                             | `.claude/skills/state/SKILL.md`                         |
| Navigate between pages, add new routes, update access control         | `.claude/skills/routes/SKILL.md`                        |
| Work with error.tsx / global-error.tsx, error boundaries, fallback UI | `.claude/skills/error-handling/SKILL.md`                |
| Follow naming conventions and component size rules                    | `.claude/rules/code-standards/SKILL.md`                 |
| Add images/icons/fonts, use Next.js Image component                   | `.claude/rules/assets/SKILL.md`                         |
| Generate a multi-stage Dockerfile for this Next.js app                | `.claude/skills/write-dockerfile/SKILL.md`              |
| Create a GitHub Actions workflow to build + deploy via SSH            | `.claude/skills/github-workflow-docker-deploy/SKILL.md` |

---

## Critical Rules (always apply, regardless of task)

1. **Routes** — Never hardcode route strings. Always use `ROUTES.*` from `app/_shared/lib/config/routes.ts`.
2. **Assets** — Never reference asset paths directly as strings. All assets (images, icons, fonts) live in `app/_shared/assets/` and must be exported from their `index.ts` before use. The `public/` folder is only for static files served at the root (e.g. `favicon.ico`).
3. **Images** — Always use `<Image />` from `next/image`. Never use `<img>`.
4. **Component size** — Files must not exceed 300–350 lines. Split into sub-components or hooks.
5. **Naming** — All component folders and files use **camelCase** (e.g. `fileUpload/fileUpload.tsx`).
6. **Imports** — Always use `@/app/_shared/` prefix for shared code. Never use relative `../../` paths.
7. **Modals & Dialogs** — Always create a dedicated, separate component file for every modal or dialog (e.g. `confirmDeleteModal/confirmDeleteModal.tsx`). Never inline modal or dialog content inside a parent component. Never use the browser's `window.confirm` / `alert`: a "Discard unsaved changes?" question goes through `askToDiscard` (`lib/hooks/useDiscardPrompt.ts`, answered by the one `DiscardPromptHost` in the root layout; `useUnsavedChanges` uses it for links). Closing or reloading the tab still shows the browser's own warning — browsers allow nothing else there.
8. **Error boundaries** — `app/error.tsx` (segment) and `app/global-error.tsx` (root layout) render the shared `ErrorFallback`. Add a nested `error.tsx` to scope recovery; catch event-handler/async errors locally and surface via toast (boundaries don't catch those).

---

## Legal documents and terms acceptance

- `/terms` and `/privacy` render the version currently published from the admin panel (`getLegalDocument` in `app/_shared/lib/data/legal.ts`), read live with `cache: 'no-store'` — never cache legal fetches: on a 404 Next keeps serving the last cached 200, so cleared documents would stay visible. There is no bundled legal copy: when nothing is published, or the API cannot be reached, the page shows its "not available yet" state. Published admin-created documents render at `/legal/[slug]` (`getCustomLegalDocument`; anything else is a 404) and are listed after the built-in pages in the switcher and related links (`getCustomLegalLinks`, empty when the API is unreachable).
- Published text is Markdown. `parseLegalMarkdown` (`lib/utils/legalMarkdown.ts`) reads a deliberately small subset (sections, lists, tables, links, `**bold**`, `*italic*`) into the sections and blocks the legal pages render; links are limited to site paths, in-page anchors, `https:` and `mailto:`. Its tests run with `npm run test:legal`.
- Both signup forms name only the legal documents that are published: `useSignupTerms(role)` reads `GET /legal/documents` and `SignupTermsLabel` (`components/forms/signupTermsLabel/`) builds the sentence (pure rules in `lib/utils/signupTerms.ts`; with none published it is the 18+ confirmation alone). The list goes to the API as `shownTerms`; a 409 `SIGNUP_TERMS_CHANGED` (`termsChanged` in `authErrors.ts`) re-reads it and unticks the box.
- After sign-in, `useSignIn` sends anyone with pending terms to `ROUTES.ACCEPT_TERMS`. The axios interceptor does the same when the API refuses an action with `code: TERMS_ACCEPTANCE_REQUIRED`. Acceptance is always an unticked checkbox plus an explicit submit — never "by continuing you agree".
- The "Terms You've Accepted" pages use `LiveAcceptanceRecords`, which reads `GET /legal/acceptances`.
- Provider sign-up (`components/forms/providerSignupForm/`) is two steps: the account — with one unticked checkbox covering the published ones of the Terms of Service, Privacy Policy and Provider Terms, and 18+ — then the emailed code, after which the provider is signed in and lands on the dashboard.

## Provider setup (dashboard checklist)

- A provider can sign in at any stage. The backend owns the stage (`setup`, `in_review`, `active`, `rejected`) and the checklist ticks: they arrive with `GET /users/me` (`provider`) and are mirrored into two cookies by `mirrorProviderStage` (`lib/utils/providerStage.ts`) on sign-in and on every account sync, because the server-rendered provider layout reads the cookies. The cookies decide only what is drawn; the API refuses what an unapproved provider may not do.
- The checklist (`components/provider/setup/`) reads and saves through `providerSetupApi` (`/provider-applications/me/…`). `SetupDraftProvider` holds the saved listing plus unsaved edits; `lib/providerSetup/mapSetup.ts` is the only place that knows both the draft's shape and the API's. Each step's `onSave` resolves to the lines the API refused, or to nothing.
- Category questions come only from each category's forms (`lib/types/forms.ts`): `useServiceForms` reads each service's profile form (`GET /categories/:slug/forms/profile`, refetched on every visit and tab focus) and the package questions arrive inside the package form. `lib/forms/formQuestions.ts` turns a form into what the screens draw — one row per profile subcategory (`serviceRowsOf`), section groups, flat question lists — and `CategoryQuestions` / `ServiceQuestions` draw one input per question type. Saved answers carry the `formVersion` they were checked against. Never render a question by its key, and never hard-code a category's questions in the web app: `constants/categoryFields.ts` holds only the question and answer shapes the inputs draw.
- The payout step is informational until Stripe is connected (Plan 4) and is never needed to submit.
- Identity is the third row, after packages — saving packages opens it until verified (`steps/identityStep.tsx`, `useIdentityVerification`, `lib/api/identity.ts` → `/provider/identity`): optional, so never counted in `REQUIRED_STEPS`; usable while the listing is under review. Start opens Stripe's hosted page in a new tab with an "Open Stripe" fallback link; the link is never stored. Status refetches on focus and every 15 s while Stripe is checking, and only the API's `verified` ticks the row. With `mode: 'manual'` (Stripe not set up) the button is Request Verification and the request waits for an admin, without polling.
- Package forms come from the API (`usePackageForms(stage, slugs)` → `GET /package-forms`: Bachi's fixed sections plus the category's package questions in the `questions` section) and are drawn by `TemplatePackageForm` (`components/provider/packageForm/`) in both sign-up and Settings; never add a package field in code. `lib/packageForm/` converts between the form value and the stored shapes (`answers`, `formVersion`) and mirrors the API's checks. Every edit uses the current form, and answers to questions no longer asked are dropped. A Settings save on a replaced form (409 `package_form_changed`) reloads the form and keeps the edits; packages saved on an older form show "Update needed" (sign-up) or "Review" plus the `#template-changes` panel (Settings), which asks `GET /package-forms/changes` once per service. The sign-up form asks Maximum guests, Minimum hours and Minimum spend like Settings; `toSetupDraft` and `packagesInput` keep them only when set (a $0 minimum spend is set).

---

## Insurance expiry

- The Insurance screen (`LiveInsurance`, Settings › Insurance and the sign-up checklist) reads top to bottom: an intro with **Add a policy**, "Your services" (`ServiceCoverCards`: one card per service with one status badge, what it needs, why it is not covered and what missing cover means), "Your policies" (`PolicyList`: fold-open rows with status, services and dates; amounts, review notes, View proof and Renew or correct inside), "Check a date" (`CoverageDateCheck`, a date picker) and any certificates left from the application. Every code the API sends is put into words in `lib/insurance/insuranceWords.ts`; never print a raw status or reason. The policy form's Cancel/× ask "Discard?" in place of its footer buttons when anything was entered.

- The policy form (`components/provider/insurance/policyForm.tsx`) asks cover amounts per ticked service (`PolicyCoverageFields`): each service's cover types with its rules beside the box and a warning when an amount is below that service's minimum; every line is sent with its `categoryId`, so an amount counts only for its own service.

- An approved provider's dashboard opens with `InsuranceExpiryCard` (`components/provider/overview/`) when approved insurance is within its warning period or has ended and no renewal has been sent: one alert per policy, linking to `ROUTES.PRO_INSURANCE`. It reads `GET /provider/insurance/expiry` under `insuranceKeys.expiry(userId)`, which sits under the overview key, so sending a policy refreshes it. The bell notices and emails come from the API's hourly check.

## Custom quotes

- Screens live in `components/quotes/` (`request/`, `workspace/`, `offer/`, `inbox/`, `shared/`); every quote route wraps its screen in `shared/quotePageFrame.tsx`, the dashboard page frame that carries the gutter. Their logic is pure and Node-tested: `lib/quotes/requestDraft.ts` (customer form), `offerDraft.ts` and `offerInput.ts` (provider offer), plus the display helpers (`tests/quote*.test.mjs`).
- Totals come only from `@bachi/quote-pricing` (`priceQuote`, `eventWindow`, `QUOTE_LIMITS`); the API recalculates and refuses a different total (`price_mismatch`). Never compute a quote total anywhere else.
- Buttons come from the server's `allowedActions`, adjusted only for an offer that expires on screen (`liveActions`). Cache keys come from `quoteKeys` (account-scoped); failures go through `describeQuoteError`, which keeps the input and names a recovery.
- Browser checks: `node --test tests/browser/customQuotes.spec.mjs` (mocked API, dev server on :3000). `customQuotesLive.spec.mjs` runs only with `QUOTE_LIVE=1` and test accounts, and writes real rows.

## Session state and the profile photo

- The signed-in account in Redux (`state.user.user`) is a persisted copy of the backend's. `AccountSync` (root layout, `useAccountSync`) re-reads `GET /users/me` on load, every 40 minutes and on tab focus and writes it with `syncAccount`. A provider who is not live yet is re-read on every page change and every tab focus, so an admin's approval, rejection or request for changes shows on their next move; when the stage changes it rewrites the stage cookies, re-reads the listing (`PROVIDER_SETUP_KEY`) and calls `router.refresh()` (`tests/browser/providerStageSync.spec.mjs`). After saving account data, dispatch `syncAccount(account)` with the server's response rather than patching fields by hand.
- A profile photo is saved by uploading the file (`filesApi.upload('profile_image', blob, name)`) and sending the returned id as `avatarFileId` in `userApi.updateCurrentUser`; `null` removes it. `user.avatar` is a signed link that expires within the hour — never store a data URL or a local preview there. `Avatar` falls back to initials if a link fails to load.

## Categories

- The provider application form takes its category choices from `getApplicationCategories` (`app/_shared/lib/data/categories.ts`): the categories active in the admin panel (`GET /categories`, revalidated every 5 minutes), which are the only ones the API accepts. The bundled list without Hibachi is only the fallback for when the API cannot be reached.
- Marketing pages (`getCategories`, `getCategoryBySlug`) still read the bundled `CATEGORY_SEED`, including the Hibachi page, until Plan 2 Task 6 wires discovery to the API.

## Provider profile

- The provider's packages (`/pro/packages` and Settings › Packages, `LivePackages`) are one folded row each (`packageRow.tsx`: name, price, on/off switch, Edit and a "⋯" menu with Duplicate and Archive, `packageMoreMenu.tsx`); a row opens to show what it includes, its limits and add-ons. A provider with more than one service gets All · Chef · DJ tabs with counts, and an Archived tab once anything is archived (`packageServiceTabs.tsx`, restore from there); each tab asks the API for only what it shows (`GET /provider/packages?category=&state=current|archived`, which also returns every service's `packageCount` and `archivedCount`).
- The provider's public profile is edited in Settings (`/pro/settings`; `/pro/profile` no longer exists). Since 2026-10-13 (`docs/plans/2026-10-13-provider-settings-tabs.md`) the menu is Profile Settings (personal details, business name, `AboutSection`) · Services (`ServicesSection` with `ServiceDetailsPanel`) · Packages · Availability · Travel Charges (`TravelSection`) · Insurance · Security (password, Danger Zone) · Payment Settings · Notifications · Terms; the tab bodies are in `components/provider/settings/tabs/`. Each listing tab sits behind `ProviderSettingsGate` (`provider/settings/providerSettingsGate.tsx`), which shows the setup/review notice until the listing is approved and hands the tab the profile (`providerProfileApi.get()`) and categories it asks for. Each section has its own Save, validation, error notice and confirmation, calling its own route (`PATCH /provider/profile/about|services|travel-charges|category-details/:slug`). `SettingsTabs` mounts only the open tab, marks every cached read stale on each tab click so the tab loads fresh, asks before leaving unsaved edits (`hasUnsavedChanges` from `useUnsavedChanges`), and maps old anchors (`?tab=profile#service-details`) to the tab that now holds them (`anchorTabs`).
- `ServiceDetailsPanel` draws each offered service's profile questions (`useServiceDetails`: the current profile form and the version the provider's answers are on, `GET /provider/profile/category-details/:slug/form`) and stores the answers on the profile (`categoryDetails`, seeded from the approved listing). "View new version" appears only when the profile form has a newer version than the answers. A service with no profile questions has no row. A row's "x/y answered" counts every live profile question, the number the admin's profile form shows; a yes/no counts as answered (an unticked box means No) and is never listed as to finish. A row is Complete only when every question is answered: blank required ones show "N to finish", then blank optional ones "N optional left" (so a new subcategory of optional questions is not Complete before it is answered). Package counts that stop a service being dropped come from `useProviderSetup` (`GET /provider-applications/me`).
- The photo in the first section is the account photo: it is uploaded and set with `userApi.updateCurrentUser` before the section is saved, and the session is synced from the server's answer.
- Credentials and the "live profile" link are not shown yet; they wait on insurance review and public provider pages (Plan 2 Tasks 4 and 6).

## Search

- `/search` asks `GET /providers/search` with the search state (`toProviderSearchParams` in `lib/utils/searchProviders.ts`), the "When" date included: the API lists only providers bookable that day, so cards carry no "not available" note and counts and pages stay right. A dated search with no results offers "Search Any Date" (`NoResults`).

## Saved addresses and Google Maps

- The Add/Edit address dialog (`components/account/addressDialog/`) offers Google's US address search and a centre-pin map when `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` is set (`web-app/.env.local`, never committed; restrict it to the site's referrers and to Maps JavaScript, Places API (New) and Geocoding). `lib/maps/googleMaps.ts` loads Google once and reports `unavailable` for a missing key, a script failure, a timeout or a refused key (`gm_authFailure`); the dialog then shows the manual fields with "Address search isn’t available right now. Enter the address below."
- Coordinates belong to the address they were found for (`lib/maps/addressLocation.ts`): a pick or a moved pin is sent while the fields are unchanged, an edited or typed address is geocoded on save (`useAddressLocation`), and no Google failure blocks a save. `lib/maps/placeAddress.ts` turns Google's parts into Street, City, State and ZIP. Saved addresses with coordinates show "On the map"; Undo restores the location too.
- Browser checks: `node --test tests/browser/savedAddressMaps.spec.mjs` (Google stubbed, blocked or refusing; dev server on :3000). Pure rules: `node --test tests/addressMaps.test.mjs`.

## Settings and the staging merge (2026-10-02)

- Settings is one tabbed page per role (`/account` and `/pro/settings`, `SettingsTabs`); the old section addresses redirect onto the matching tab (`proxy.ts`; `/pro/settings/security` → Security). The tabs render the backend-wired components: `ProfileForm` (reads the session, no props), `LiveAcceptanceRecords` for "Terms You've Accepted", and `DangerZone`, which asks `GET /users/me/obligations` whether deactivation is blocked.
- Provider sign-up is still the 7-step application that the backend requires before sign-in (`forms/providerApplicationForm/`). The "account first, set up from the dashboard" screens from the design branch (`components/provider/setup/`, the `provider_stage` cookie, `lib/config/mockAuth.ts`) are in the tree but run on mock data and are not reachable through the real sign-up; adopting that flow needs backend changes first.
