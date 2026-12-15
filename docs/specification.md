# Bachi — MVP Specification

**For: Harrison Green / Bachi LLC**

---

## 1. What Bachi Is

Bachi is a marketplace app connecting people planning events (customers) with the people who work those events (chefs, DJs, bartenders, photographers, and waitstaff/servers at launch). A customer finds a provider, books them, pays through Bachi, and Bachi pays the provider afterward, keeping a commission. It works on phones, tablets, and desktop.

## 2. The Three Kinds of Users

- **Customers** — sign up, search/browse providers, book, pay, message providers, manage their bookings, leave a review afterward.
- **Providers** — sign up, build a profile and service menu, set pricing and availability, accept/decline bookings, message customers, get paid.
- **Admin (you and your team)** — approves new providers, can edit anything, resolves disputes, manages promo codes and featured providers, sees marketplace analytics, and — this is the design principle we built everything around — **can always manually override the automated system** when something unusual happens.

## 3. Getting a Provider Onto the Platform

A provider fills out a "Become a Partner" application — profile, services/pricing, photos, service area, availability. This creates a hidden draft listing and notifies you. You approve or reject it. Approval automatically makes the profile live — you're reviewing applications, not manually building listings yourself.

**Identity check (added 12 October):** providers verify their identity with Stripe Identity during onboarding: a photo of a government ID and a live selfie, checked by Stripe. It never stops a provider from setting up or submitting their listing. You see the result, and the name on the ID beside the account name, before approving; approving someone who hasn't passed needs a written reason, which is kept in the audit log. Background checks (the "Checkr" idea discussed early on) are still **not** in this MVP, and your manual approval remains the final say. Details: `docs/superpowers/specs/2026-10-12-provider-identity-verification-design.md`.

## 4. How Pricing & Service Menus Work

This was your clearest requirement, so we built around it directly: **nothing about pricing or booking fields is hard-coded per category.**

- Each provider builds their own packages (e.g. "Classic Hibachi — $110/person," "Premium Hibachi — $145/person") with their own pricing style — per person, hourly, or flat rate — plus a minimum guest count, what's included, and paid add-ons (lobster +$30/person, extra hour, etc.).
- A customer who doesn't see a package that fits can request a **custom quote**; the provider sends back a price through Bachi, and the customer accepts and pays the same way as a normal booking.
- You can create an **entirely new service category from the admin panel** — not just chef/DJ/bartender/photographer, but something like "yacht charters" later — and define what information that category needs, without asking a developer to build it. This is a bigger technical lift than a fixed category list, and it's the option you chose, so it's built into the MVP from day one.
- At launch, **five** categories go live together: **Chef, DJ, Bartender, Photographer, and Waitstaff / Servers.** Each one is seeded with the specific fields you listed — cuisine types and service style for chefs, genres and lighting for DJs, bartender counts and mixers, edited-photo counts and delivery timeframes, server counts and serving style — and every one of those fields stays editable from your admin panel afterwards.
- Adding waitstaff as a fifth category **does not change the price or the timeline**. Because you chose the build-your-own-category system rather than a fixed list of four, a fifth category is configuration and testing, not development. That decision is now paying for itself.
- Every category supports **travel charges**: providers set the area they cover for free, then charge outside it with a flat fee, a per-mile rate, or a custom travel quote, plus at-cost pass-throughs like parking, tolls, and ferries. The customer always sees every travel charge before paying.

## 5. The Booking Flow

1. Customer picks a package (or an accepted custom quote), sets the date/guest count/add-ons, agrees to the booking terms, and checks out. Their card is **authorized** at this point — the money is held against their card, but not actually taken yet.
2. Provider accepts or declines, within a response deadline — **24 hours by default, changeable by you**. On accept, the card is charged for real. On decline — or if they don't answer in time — the hold is simply released and nothing is ever charged.

   **Why it works this way:** Stripe's processing fee is not refunded when you refund a customer. If Bachi charged the card at checkout, every declined request would cost you the processing fee with no revenue against it — roughly $85 on the $2,900 example booking. That's a percentage of the charge, not a flat fee, so it scales: small on a $500 booking, several hundred dollars on a $10,000 event. Providers decline routinely (already booked, wrong date, too far away), so that would be a permanent leak. Holding rather than charging means a decline costs nothing. The customer's experience is the same either way: their funds are committed from the moment they check out.
3. On the day, each booking has a **private 4-digit arrival PIN** the provider enters when they show up — this timestamps their arrival and is the main evidence we lean on if there's ever a "did they actually show up" dispute.
4. Provider marks the job complete when finished, which starts a **48-hour window**. In that window the customer can confirm it went fine or report an issue. If nobody reports anything, the booking completes on its own and the provider is paid. If the provider forgets to mark the job complete, the system starts the same 48-hour clock automatically from the event's scheduled end time, so a booking can never get stuck.
5. Anything that changes an existing confirmed booking — guest count, venue, time, added services — goes through an approval step from the other party before it takes effect. Nobody gets a surprise charge or a surprise change.
6. Separately: if a provider later raises or lowers their package price in their catalog, that's a different event entirely and needs no approval from anyone — it only applies to new bookings made after the change. It never reaches back and touches a booking that's already confirmed; that booking simply keeps the price it was confirmed at.

## 6. Payments & How Money Actually Moves — the part you asked us to be explicit about

This is the highest-stakes part of the build, so here's the exact sequence, not just the general idea:

**Step 1 — Customer pays.** The card is authorized at checkout and charged once the provider accepts (see section 5). The full amount goes to Bachi — providers never collect the main payment directly, and that's a hard rule.

**Step 2 — Bachi holds the funds.** Money is held on Bachi's side (technically, on Bachi's Stripe balance, not sent to the provider yet) until the job is done and the dispute window has passed. This behaves like an escrow, functionally — **we will not use the word "escrow" in any customer- or provider-facing text without your legal sign-off**, per your own note, but that is what it does.

**We checked this against Stripe's own documentation on 1 September, because it's the assumption everything else rests on.** Stripe documents holding funds on the platform balance as a supported pattern and describes our exact use case: *"the typical use case for holding funds is on-demand services platforms, where the marketplace usually waits for the service to be completed and confirmed before paying out to the service provider."* Their caution is against platforms holding money *arbitrarily* — ours has a stated purpose, a committed release event, and a duration measured in days. For US platforms their compliance ceiling on held funds is **two years**; we use about two days. This should make your attorney's review of the payment-holding structure a shorter conversation.

Two things to action on the Stripe side:

- **Ask your Stripe account manager for "funds segregation" access.** It's a preview feature that keeps held provider money in a protected state rather than sitting in the same pot as Bachi's own fee revenue and the sales tax you've collected. It doesn't change how anything works — it's a safeguard, and preview access takes lead time, so it's worth starting before launch rather than after.
- **The provider account type has changed on Stripe's side.** Our earlier documents recommended "Express accounts"; Stripe has since marked that model as legacy and directs new platforms to their current one. We've updated the technical specification accordingly. Nothing about the money flow, your liability, or the fee structure changes — it's the same design expressed in Stripe's current terms.

**Step 2b — The exact configuration, written out for your CPA (15 September).** This is the table to forward. Every line is settled and none of it is waiting on anything:

| What | Setting | What it means in plain terms |
|---|---|---|
| Who pays Stripe's processing fees | **Bachi (the platform)** | **The line your CPA needs.** Stripe's rule is that it issues 1099-Ks only where the *provider* pays the fees. Bachi pays them, so Stripe issues nothing — the reporting obligation is Bachi's. |
| Who sets the pricing | **Bachi** | The second half of the same Stripe rule, and it points the same way. |
| Merchant of record | **Bachi** | The charge is Bachi's; the customer's statement shows Bachi. |
| What providers can do with their account | **Receive transfers only** | Providers can receive money from Bachi; they can't take card payments themselves. |
| Payment pattern | **Separate charges and transfers** | The customer's card is charged to Bachi; a separate transfer pays the provider later. This is what makes the payout hold possible. |
| Provider dashboard | Stripe's lightweight **Express** dashboard | Where a provider sees their payouts and their tax details. |
| Who carries losses and negative balances | **Bachi (the platform)** | Chargebacks and provider negative balances land on Bachi, as described in Steps 8c and 9. |

For completeness: Stripe is mid-transition between two versions of their account system, and the tool that collects and verifies provider tax details is documented against the older one. We checked, and Stripe supports using both together on the same account — so Bachi uses their current system and switches the tax collection on through the older interface. That's a detail of which function we call; it changes nothing in the table above, and nothing your CPA needs to weigh.

**Step 3 — The clock after the job (confirmed by you, 1 Sep).** One window, not two:

- The provider marks the job done. That starts a **48-hour dispute window** — the exact "2-day hold" you described.
- The customer can confirm the job went well during that window. Confirming is recorded (it's useful evidence), but it doesn't shorten the 48 hours — the clock is the same either way, so what a provider is promised is always true.
- **If no dispute is opened in the 48 hours**, the provider becomes eligible for payout and it's sent the next business day. **Worst case is about 2–3 days** from job finished to money moving.
- **If the customer opens a dispute inside the 48 hours, the provider's payout is frozen automatically** until you resolve it. There's **no automatic deadline on Bachi** to resolve — the money simply stays held. Disputes are aged in your queue so nothing gets forgotten, but nothing is ever released automatically in either direction.
- **When you resolve it**, you can release the full payout, refund the customer in full, do a partial refund with a partial payout, or record a different resolution entirely. The refund and the payout are written together, so the two can never disagree.
- **If the provider never marks the job complete** — which happens — the 48-hour clock starts automatically from the event's scheduled end time (plus a short grace period you can set). Nobody's booking hangs, and the customer still gets a full window.

**Step 4 — Bachi's cut.** Two fees, not one:

- **15% provider commission**, taken out of what the provider is paid, on their service price and their paid add-ons.
- **5% customer service fee**, added on top at checkout.
- **Nothing** is taken from tips, sales tax, or genuine travel reimbursements (parking, tolls, ferry).

On your $2,000 example: customer pays $2,100 plus applicable taxes and travel, provider receives $1,700, Bachi's gross platform fee is $400 before Stripe costs and refunds.

Both percentages are set **platform-wide** from the admin panel, and changing them later never rewrites bookings already taken.

You'd mentioned wanting to vary rates by category or for individual providers too. For V1, you confirmed that both rates are controlled platform-wide. The underlying structure keeps category and provider scopes so those controls can be added later without rebuilding bookings or payments.

**The base for both percentages is now confirmed (1 Sep):** service price + paid add-ons for the 15% *and* the 5%. Sales tax, tips, and genuine travel reimbursements are outside both.

One thing to note: your updated master brief (§9) describes a *different* structure — a single ~15% fee added on top of the provider's price with nothing deducted from the provider. We're building the structure from your latest notes (15% from provider + 5% from customer) as the newer and more specific of the two; that PDF section is superseded.

**Step 4b — Card processing fees.** Because Bachi is the merchant of record, Stripe's processing fee comes out of Bachi's balance by default. Our recommendation is the cleanest one: **let the 5% service fee cover it.** At realistic booking sizes, 5% comfortably exceeds standard card processing, so the cost is absorbed inside one clearly-disclosed "service fee" — no separate surcharge line. The alternatives are deducting it from the provider's transfer (allowed, but must be written into the Provider Terms) or showing customers a separate "card processing fee" line. That last one is the only option with real restrictions attached — surcharge rules and state disclosure laws apply to fees presented as card surcharges, and New York and Florida are both launch markets. That's a question for your attorney, and our recommendation avoids needing to ask it.

**Step 4b-ii — When Bachi eats the processing fee.** Worth knowing exactly, because it's the one cost you can't pass on. **Stripe does not give the processing fee back when you refund a customer** — full refund or partial, any reason. It's spent the moment the card is charged.

| What happens | You refund | You earn | Processing fee |
|---|---|---|---|
| Customer cancels 7+ days out (100% of the service price back) | The service price; **you keep the 5% service fee** | The 5% | **Covered by the retained service fee** |
| Customer cancels 3–7 days out (50% back) | Half the service price; you keep the 5% | Commission on the half you keep, plus the 5% | Covered |
| Customer cancels inside 72 hours | Nothing | Everything | No exposure |
| **Provider cancels** | Everything, **including the 5%** | Nothing | **You absorb it** — recovering it from the provider is your call, case by case, never automatic |
| **Provider declines a request** | — | Nothing | **Avoided entirely** (nothing was charged) |
| Request expires unanswered | — | Nothing | **Avoided entirely** |
| Chargeback | The amount | Nothing | Absorbed, plus a dispute fee — who ultimately bears it is your determination |
| Bachi's own mistake (duplicate charge etc.) | Varies | Nothing | Absorbed — your error, your cost, tracked as its own line in reporting |

Three things reduce it: the authorize-then-charge flow above removes the two most common cases outright; the **5% service fee is kept on every customer cancellation** (your 1 Sep decision), which covers the processing cost even on a 100% refund; and Bachi's own errors are absorbed deliberately and tracked separately so they don't distort provider or customer records.

Provider-caused costs are still **recoverable** — we're building the machinery for that — but nothing is deducted from a provider automatically. That stays your decision per case, pending your attorney's confirmation of what the Provider Terms can permit.

**Step 4c — Sales tax.** Nothing about tax is hard-coded. Tax is worked out at checkout from configurable rules that can depend on event location (state, county, city), service category, and which specific charge is being taxed — the service, an add-on, a travel fee, a travel reimbursement, or the Bachi service fee itself. Each charge on a booking is stored as its own line with its own "is this taxable / is this commissionable" flags, which is what makes your CPA's eventual answer a settings change rather than a checkout rebuild. **Stripe Tax is the likely production choice** and it plugs into that same interface; whether it fully covers Bachi's marketplace-facilitator obligations in each state is your CPA's determination, not ours.

**Step 4c-ii — One behaviour of Stripe Tax you should know about.** If a booking comes in from a state where Bachi isn't registered, Stripe doesn't warn you or throw an error — it quietly returns **zero tax** and the booking goes through. That's their documented behaviour, and it's the reason we're building our own check that runs *before* the tax calculation: if the event location isn't on your registered list, the booking is blocked and your team is alerted, rather than completing with no tax on it.

It matters because the failure is invisible. A booking with no tax line looks exactly like a booking that was correctly determined to be tax-exempt. The difference only surfaces when someone asks for the money, by which point it comes out of your margin rather than the customer's card. All three launch markets will be configured before go-live, so in practice this should never fire — it's there so that expanding into a new state can't silently create a liability.

**Step 4d — Travel charges (confirmed 1 Sep).** Two different things, kept separate:

- **The provider's travel fee** — their disclosed charge for making the trip, using whichever structure they've set up (free radius, flat fee, per-mile rate, or a custom quote). The customer pays it as part of the booking, having seen it before checkout. **No receipt requirement and no cap** applies to it — it's a price the customer agreed to, not an expense.
- **At-cost reimbursements** — parking, tolls, ferry tickets. These are handled separately, and *these* are where receipt requirements and sensible per-booking limits apply.

Genuine reimbursements are outside **both** the 15% commission and the 5% service fee. Whether the flat/per-mile travel fee itself is commissionable stays a switch set to "no" by default, and the tax treatment of travel charges waits on your CPA — both are settings changes, not code changes.

**Step 5 — Refunds and commission.** If a booking is refunded (fully or partly), Bachi's commission is refunded in the same proportion — so if a customer gets 100% back, Bachi keeps $0 from that booking, and if a customer gets 30% back, Bachi's cut shrinks by 30% too. This is the fairer, more standard approach compared to Bachi always keeping its full cut regardless of outcome, and it's what we built by default (admin can still manually waive commission entirely as an override, same as any other exception).

**Step 6 — Tips.** Fully optional, offered after the job's done, 100% goes to the provider — Bachi takes nothing from tips.

**Step 7 — If a payment fails** (say, a later add-on charge gets declined): the customer is notified right away and has 48 hours to fix their payment method before we void the charge or escalate the booking.

**Step 8 — Refunds go back to the card (Bachi Credit removed from V1, your decision 1 Sep).** Whenever a customer is owed money — a cancellation refund, a dispute outcome, a goodwill gesture — it goes back to their **original payment method**. There is no credit balance, no expiry rules, and no mixed credit-and-card refunds to explain to anyone. Promo codes are unaffected; they're a discount at checkout, not a stored balance.

Two consequences worth knowing, because they're the trade-off you're accepting: a card refund **can't be un-issued** the way a credit could, so larger refunds sit behind the stricter admin permission tier; and Stripe's processing fee isn't returned on a refund, so a goodwill gesture now carries that cost where credit wouldn't have. Platform credit stays on the V2 list if it becomes worth having.

**Step 8b — Preventing the most common chargeback.** The biggest single reason people dispute a charge with their bank is simply not recognising it — they booked in March, the event is in June, and an unfamiliar name appears on their statement. So the charge shows up as something like `BACHI* CHEF MARCO` rather than a bare company name, and the booking confirmation email tells them in advance exactly what to expect on their statement. Cheap to do, and it avoids disputes rather than fighting them.

**Step 8c — How long chargeback exposure actually lasts.** Worth knowing because it's longer than most people expect. Customers can normally dispute a charge with their bank for 120 days — but for services booked in advance, that clock starts on the **event date**, not the payment date. So a booking paid in March for a September event can be disputed as late as January. Since almost every Bachi booking is paid well before the event, that's the normal case rather than an edge case, and it's why provider payouts are tracked against a running balance rather than treated as closed once sent.

Two related things: winning a dispute still costs a small non-refundable fee, and while a dispute is open the card networks don't allow a refund outside the dispute process — so if you'd normally just refund a customer to make a problem go away, that option disappears once they've gone to their bank. The admin panel tells you that rather than letting you try.

**Step 9 — Chargebacks (the bank reversal case), confirmed 1 Sep.** Separate from an in-app dispute: if a customer goes to their bank instead:

- Any **unpaid provider payout on that booking is put on hold automatically** — that part *is* automatic, because holding money can be undone and paying it out can't.
- Bachi assembles the evidence pack for you to submit: the booking record, messages, arrival and completion evidence, payment history, and the terms the parties accepted.
- **If the bank sides with the customer, the loss is not automatically assigned to the provider.** You decide, case by case, whether the provider was responsible, Bachi was, or the loss should be allocated some other way — and that decision is recorded. Only a "provider responsible" determination posts anything against their balance. Your attorney is confirming the contractual rules for deductions and negative balances, and nothing is hard-coded ahead of that answer.

**One hard limit worth knowing, which we confirmed with Stripe's documentation on 1 September.** Deciding a provider owes the money and actually *getting* it are different things. If they've already been paid and moved the money to their bank, there's nothing to reverse. Stripe can then try to debit their bank account — but only if you've enabled that, which is itself something your attorney needs to sign off in the Provider Terms. If that fails, the provider's Stripe balance sits negative, and **after 180 days Stripe closes it out by taking the money from Bachi's balance automatically**. So an uncollected provider debt eventually becomes yours whether or not anyone decided it should. We're building the reporting to surface ageing negative balances long before that point, and the admin screens will show you what was actually *recovered* rather than just what was *decided* — those are not the same number, and a system that conflates them will overstate your revenue.

**Step 10 — Multiple providers, one event.** V1 stores bookings in a way that can group providers under one event, but customers book and pay for one provider per checkout. In V2, a customer can book a chef and a bartender in one checkout and pay once. Bachi will then track each provider's payout and commission separately, so one provider's cancellation does not affect the other's payment.

**Step 11 — Collecting providers' tax details (15 September).** Provider onboarding collects **tax entity type, legal name, taxpayer identification number, and business address**, gathered inside Stripe's own flow wherever possible so Stripe checks the name and number against IRS records rather than us taking it on trust. We store the last four digits and the verification status; the full number stays with Stripe.

There's a useful piece of enforcement that comes with it: once this is switched on, Stripe automatically **stops payouts to any provider who hasn't supplied verified tax details by $600 in earnings** — the same threshold as the form. So the chasing is done for you, and the records are complete at filing time rather than reconstructed in January. The one catch is that it has to be switched on when a provider's account is created; applying it later to someone already earning stops their payouts on the spot. That's why this belongs in onboarding now rather than in a tax sprint later.

**Step 12 — The records your CPA asked us to keep.** Gross customer payments, Bachi's commission and service fee, sales tax collected, refunds, and provider payouts are all tracked per booking, and per line rather than as totals. Two of them are worth explaining:

- **Stripe's processing fee on every transaction**, recorded as the actual figure Stripe reports rather than calculated from a percentage. Real fees move — international cards cost more, refunds keep the original fee, disputes add their own — and a calculated number wouldn't match Stripe's own statements, which is exactly the reconciliation your accountant would be doing.
- **Activity by state**, as its own report: bookings, gross payments, Bachi fees, Stripe fees, refunds, and payouts per state per period — shown both by *where the event was* (which drives sales tax) and by *where the provider is based* (which drives their 1099). Those are two different questions and one report can't answer both, so it shows both.

All of this is reporting and record-keeping. Nothing about the fee split, the payout hold, or the tax structure works any differently.

**Still needs your (or your accountant/lawyer's) sign-off before launch**:
- **Legal sign-off on the payment-holding structure.** The mechanism itself is now verified against Stripe's current documentation (see Step 2) — funds route through Bachi's account first and transfer out after the dispute window, which is a pattern Stripe documents and recommends for exactly this kind of marketplace. What your attorney is confirming is the *legality* of that structure for Bachi specifically, not whether it's technically supported.
- Your CPA's determination on sales tax by state, category, and charge type — including whether your 5% service fee and travel fees are taxable.
- Your CPA's determination on whether flat/per-mile travel fees should be commissionable (the switch is already built).
- **1099s for providers — the form type is still your CPA's call, but the setup behind it is now settled.** Payments settle through Bachi's account and Bachi pays the processing fees, so Stripe does *not* issue these forms for your providers automatically; the obligation is yours. That single fact — Bachi pays the fees — is what your CPA needs, and it follows directly from the account configuration described in Step 2. Stripe sells a separate tool that generates and files the forms, which is the route we'd take rather than building it. What's left to check is which form applies. One (the 1099-NEC) is a single test: **$600 a year** paid to a US taxpayer. The other (the 1099-K) federally requires **both** more than $20,000 in volume **and** more than 200 transactions — note the *and*, since 200 separate bookings in a year is a high bar for event work even where the dollar figure isn't. States can set lower 1099-K thresholds than the federal one, which is also for your CPA to confirm. It matters because at $600 you'd be filing for most of your active providers rather than a handful.
- Bookkeeping treatment generally.
- **Whether you need a signed W-9 on file** for each provider, on top of the name/taxpayer-ID/address we collect and Stripe verifies. If yes, that's a document upload on the provider record, built like the insurance certificates — a small addition.
- **Whether backup withholding can ever apply** — holding back a percentage of a payment when a provider's tax ID is missing or doesn't match IRS records, then remitting it. This is a separate and much larger question than the W-9 one: it changes what a provider is actually paid, so it means payout-engine work, per-provider withholding records, and a remittance report. Worth asking early rather than at filing time.

## 7. Cancellations & Refunds

Your V1 schedule, confirmed 1 Sep, written in hours so there's no ambiguity at the boundaries, and always measured in the **event's local time**:

| How far ahead the customer cancels | Refund of the service price | The 5% service fee |
|---|---|---|
| 168 hours (7 days) or more | 100% | **Kept** |
| 72 to 168 hours | 50% | **Kept** |
| Under 72 hours | Nothing | **Kept** |
| **Provider** cancels, any notice | 100% to the customer | **Refunded** |

Exactly 168 hours out is the 100% tier; exactly 72 hours out is the 50% tier.

**The 5% service fee is non-refundable when the customer cancels** — including when they cancel far enough ahead to get the whole service price back. That's your decision, and it's the thing that covers the card processing cost you can never get back. Because it genuinely surprises people, it is **stated in plain language on the checkout page**, inside the terms block the customer ticks, right next to the cancellation tier that applies to their date — not buried in a linked document. A customer who finds out afterwards is a chargeback.

**If part of the service price is retained**, Bachi's 15% commission applies to that retained amount, so a cancellation isn't a loss-maker.

The whole schedule is **editable from your admin panel** — the number of tiers, the cut-offs, and the percentages. Changing it later needs no developer. When you do change it, bookings already taken keep the policy they were booked under; only new bookings get the new one. That protects you from a customer arguing you changed the rules after they paid.

**When money is owed to the provider after a cancellation**, it isn't paid out at the moment of cancellation — it stays scheduled against the **original event date**. Cancellations get contested, and paying immediately means clawing money back afterwards.

**Admin can always override**, at any tier, in either direction — weather, illness, safety, a provider no-show, or anything else exceptional. Every override is logged with who did it and why.

**When a provider cancels**, the booking doesn't just end. The customer is asked which they'd prefer: take the full refund, or have Bachi help find a replacement.

Finding the replacement is your team's job in V1, not an algorithm — that's what you asked for, and automated matching is on your own V2 list. Your team gets a task, finds a candidate, and **gets that candidate to say yes before the customer sees them**, so the customer is choosing between a refund and something real rather than a maybe.

Everything runs on a clock, and every clock defaults to refunding: the customer has 48 hours to decide (or until 24 hours before the event, whichever is sooner), your team has until 24 hours before the event to find someone, and if nothing is secured by then it refunds automatically and the customer is told. Nobody is left hoping on the morning of their event.

The original payment is already held, so the replacement is paid from it. Costs more — the customer approves the difference first, or you absorb it. Costs less — the difference comes back automatically. Commission and tax recalculate on the new amount. The provider who cancelled receives nothing and is flagged for your review.

**Travel charges refund too** when the service doesn't happen — the trip wasn't made. The exception is a genuinely non-refundable cost the provider had already incurred, like a booked ferry ticket; you can override that case with the amount, the reason, and the evidence recorded.

**No separate provider cancellation penalty in V1**, as you confirmed. The consequences are that the provider is flagged, their cancellation rate is tracked, and repeat offenders get suspended — plus whatever recovery of provider-caused costs your attorney confirms is permitted. We're building the mechanism to record such a recovery; it never fires on its own.

## 8. Provider Insurance

Insurance requirements are set **per category**, not one rule for everybody — so chefs and bartenders can require different coverage than DJs, photographers, or waitstaff. For each category you decide: is insurance required, what type of coverage, what minimum amount, is a document upload required, and does a missing policy block approval.

Where it's required, the application collects the insurance carrier, policy number, coverage amount, effective and expiration dates, and a document upload. All of it shows up in the application review screen so you're approving with the paperwork in front of you.

The system also **watches expiration dates**: policies get flagged as expiring soon (30 days by default) and then expired, and both the provider and your team get notified so you can request updated documents. What happens on expiry — just warn, block new bookings, or suspend — is your setting per category. Our default is warn-and-flag, because auto-suspending a provider who has confirmed upcoming bookings is a business call, not something software should decide on its own. Tell us which you want.

Your attorney/insurance advisor decides the actual requirements; the platform's job is to collect, store, enforce, and monitor them.

## 9. Terms & Records of Acceptance

- Customers accept Bachi's **Terms of Service** at signup.
- Customers accept the **booking and cancellation terms** at checkout, before payment — with the terms that actually affect them (their cancellation tier, travel charges, overtime rules) shown right there on the page, not buried in a link.
- Providers accept the **Provider Terms** during onboarding.
- Every acceptance records **who, when (date and time), which version of the document**, from what IP address, and a snapshot of the exact booking terms shown at that moment.
- Documents are **versioned** — publishing a new version never alters anyone's existing acceptance record.
- You can look up any user's or any booking's acceptance history from the admin panel. That's the record you'd pull for a chargeback or a legal dispute.

Confirmed: no formal e-signature for V1 — checkbox acceptance with this audit trail is what we're building.

**When you update your terms (confirmed 1 Sep):**
- **Bookings already confirmed stay governed by the version accepted when the booking was made.** Always — same principle as the locked price and the locked cancellation policy.
- You mark each new version **material** or **minor**. Material means providers must re-accept before they can take **new** bookings; minor is notice only.
- A provider who hasn't re-accepted can still **complete existing bookings and be paid for them**. Withholding earned money to force a signature isn't something we'll build.

The final wording of all documents, and the retention periods, are your attorney's call — the platform supplies the machinery.

## 10. Disputes & Safety

Either side can "Report an Issue" on any booking — no-show, lateness, damage, safety concerns, etc. Both sides can submit a statement and upload evidence. You see everything: the arrival PIN record, timestamps, payment history, and both statements. **The provider's payout stays frozen the whole time**, with no clock forcing you to decide.

You can resolve it however fits — release the full payout, refund the customer in full, do a partial refund with a partial payout, waive Bachi's fee, arrange a replacement, or suspend an account. Refunds go to the original payment method. Goodwill you give voluntarily is **funded by Bachi** rather than taken out of the provider's money, unless you determine the provider was responsible. Every one of those decisions is logged with your name and the time, so there's a record.

Serious matters — injury, alleged food poisoning, fraud — are treated differently: escalated for careful handling, never auto-decided by the software.

## 11. Messaging & Keeping Payments On-Platform

Customers and providers message each other in-app. Since people arranging payment outside Bachi (Venmo, cash, "I'll do it cheaper off-platform") costs you commission and removes your dispute protection, the messaging system watches for that kind of language. It doesn't block the message — it warns the user that payments need to stay on Bachi, quietly flags it for your review, and tracks repeat offenders. Built so this can get smarter (AI-based instead of just keyword-based) later without a rebuild.

## 12. Email Notifications

Yes — automated transactional email is **already in scope**, and it covers everything on your list. We will use **Postmark through its SMTP setup**. Postmark is built for transactional mail and provides per-message delivery tracking. Cost is usage-based and small at launch volumes — see the recurring-costs note below.

Customers get email for: account creation and email verification, password reset, important account changes, booking request submitted, provider accepted or declined, booking confirmation, payment receipt, payment failure, new message, change requests and reschedules, cancellations, provider cancellation with the replacement choice, refunds, upcoming event reminder, "your service is complete — you have 48 hours to confirm or report an issue," a reminder before that window closes, review request, and dispute updates.

Providers get email for: account creation and verification, password reset, account changes, application received/approved/rejected, insurance expiring or expired, payout setup incomplete, new booking request, booking confirmed, new message, change requests, customer cancellations, event reminders, payout initiated and paid, payout held, and dispute updates.

You and your team get email for: new provider applications, the insurance expiry queue, disputes, chargebacks, provider cancellations, payment or payout failures, and off-platform-payment flags.

Every email sent is **logged with its delivery status** (delivered, bounced, failed) and visible in your admin panel — so "I never got the email" is a question you can actually answer. The dashboard stays the source of truth; email is the nudge that brings people back to it. Text-message and push notifications are not in V1 (per your own brief), but the system is built so adding them later is plugging in a channel, not a rewrite.

## 13. Reviews

After a completed booking, the customer leaves a star rating and written review, visible on the provider's profile and factored into search results.

## 14. Your Admin Panel

Beyond approvals and dispute resolution: manage every account, edit any listing, manage transactions/commissions, build and manage service categories (including the dynamic field builder from section 4), create promo codes with abuse protections (minimum spend, max discount, usage limits), feature specific providers, and suspend/deactivate accounts.

**Significant actions sit behind a stricter admin permission tier** (confirmed 1–2 Sep). Always elevated, whatever the amount: payout overrides and manual releases, fee and policy changes, account termination, publishing legal documents, and admin user management. Elevated by amount: refunds of **$1,000 or more**, and provider balance adjustments of **$500 or more** in either direction. **Those two amounts are settings you control**, not numbers baked into the code — change them at any time without a developer.

## 15. Analytics, From Day One

Three layers, per your request:
- **Your admin dashboard**: user counts and growth, application pipeline (pending/approved/rejected), searches, bookings started vs. completed, revenue and platform fees, repeat customers, cancellations, and a **conversion funnel** showing where people drop off.
- **PostHog**: product usage — page views, clicks, onboarding drop-off, retention.
- **Google Analytics 4**: general site traffic and marketing attribution.

None of this needs to be sophisticated at launch, but the underlying events need to be captured from day one, since that data can't be recreated retroactively.

## 16. What's Deliberately Not in This MVP

- The **AI booking assistant** — you and we agreed to phase this in after the core marketplace has real provider and booking data to work with, rather than have it recommend near-random matches on day one.
- Background checks for providers (the Stripe ID-and-selfie check is included; see the identity check above).
- **Bachi Credit / platform credit balances** — removed at your direction on 1 Sep; refunds go back to the original payment method. On the V2 list.
- Splitting one receipt across multiple guests.
- Formal e-signatures (clicking "I agree" is enough for now).
- A provider damage-insurance program (we facilitate evidence exchange for a damage claim; we don't underwrite the claim itself).
- Social login, including Google sign-in.

## 17. Devices and Hosting

Booking, browsing, messaging, checkout, dashboards, and the admin panel all need to work properly on iPhone/Safari, Android/Chrome, and standard desktop browsers — confirmed as a hard requirement, tested across devices before launch.

Production hosting will use AWS.

The staging environment, used to review and test changes before release, runs the backend on an Ubuntu server and the admin panel on Vercel. Changes come from the staging branch. The backend uses the server's existing PostgreSQL installation and its own Redis container, with separate storage and no public Redis port. Deployment manages only Bachi's containers so other applications on the server keep running.

## 18. What We'd Recommend for V2

You asked for our opinion rather than a feature list, so here's the honest version. At launch Bachi has very few providers and very few bookings. Anything that needs data to be good — AI matching, smart ranking, dynamic pricing — gets *worse* the earlier you ship it, because it learns from noise. So the first things after launch should be the ones that remove friction from the small number of real bookings actually happening.

**Ship first — biggest return, least new architecture:**
- **Provider calendar sync (Google/iCal).** The most common reason a booking gets declined anywhere in this industry is "already booked elsewhere." Every decline is a customer you paid to acquire and then lost.
- **Instant Book for proven providers.** Request-then-accept puts hours between a customer deciding and being confirmed. Letting your best providers opt into instant confirmation is the single biggest conversion lever, and it's cheap on top of what V1 builds.
- **Abandoned-checkout and follow-up emails.** The email system already exists in V1; this is nearly free recovered revenue.
- **Multi-provider checkout** — chef + bartender + DJ in one flow and one payment. V1's booking model supports grouping providers under one event; V2 adds the customer checkout and payment split, and it raises the average booking value more than anything else on this list.
- **A phone-first "today's jobs" view for providers.** Arrival PIN, mark complete, message the customer. Fewer late arrivals and no-shows means fewer disputes.

**Once there's real volume (roughly 3–6 months in):**
- **A concierge console for your own team** — the "I need a chef, a bartender, and a DJ for 30 people in Southampton" service you described. Build it after multi-provider checkout, because it sits on top of it. This is your genuine differentiator against a generic directory.
- **The AI booking assistant.** By then it has real providers, real reviews, and real outcomes to reason over instead of guessing.
- Automated mileage/travel calculation, smarter search ranking (rating, response rate, completion rate), provider payout statements and 1099 exports, review responses and review reminders, saved cards and one-click rebooking.

**Scale and operations, after that:** seasonal market controls (you'll want these *before* the Summer 2027 Nantucket / Martha's Vineyard season, not after), admin bulk actions, cohort and supply-gap analytics, AI-based off-platform detection, SMS, native apps, and verified badges / background checks.

**What we'd deliberately push down the list:** dynamic/surge pricing (damages trust on a small supply pool), heavy dispute automation (manual resolution is better and cheaper at your volume), and splitting a bill across guests (frequently requested, rarely used, and it complicates refunds and payouts out of proportion to its value).

---

## Decisions Locked — 1–2 September 2026

Your latest note answered everything that was blocking. This section replaces the previous open-questions list; the sections above are written to match these answers.

### Money and timing

| Decision | What we're building |
|---|---|
| **Payout timing** | One **48-hour dispute window from job completion**. No dispute → provider eligible, paid the next business day (~2–3 days end to end). The window length is a setting you control. |
| **Dispute freezes payout** | Automatic and indefinite. No deadline is imposed on Bachi to resolve. On resolution you can release the full payout, refund in full, do a partial refund + partial payout, or record another resolution. |
| **Never-marked-complete** *(our default — say if you'd rather it worked differently)* | Providers forget, and completion can't be the only trigger or the booking hangs and nobody gets paid. So the 48-hour clock starts automatically from the event's scheduled end time plus a grace period — **we've defaulted that to 12 hours**, and it's a setting you can change. |
| **Base for the 5% customer fee** | Same base as the 15%: service price + paid add-ons. Tax, tips, and genuine travel reimbursements excluded from both. |
| **Cancellation tiers** | ≥168h → 100% of the service price, 72–168h → 50%, under 72h → nothing. Measured in **event-local time**. Exactly 168h is the 100% tier; exactly 72h is the 50% tier. |
| **Commission on a cancellation** | The 15% applies to any retained service amount. |
| **The 5% on a cancellation** | **Non-refundable when the customer cancels**, at every tier, and disclosed on the checkout page before payment. Refunded in full when the provider cancels. |
| **Paying the provider after a cancellation** | Scheduled to the **original event date**, not paid at the moment of cancellation. |
| **Card handling** | Authorize when the request is submitted; charge only when the provider accepts; release the hold on a decline or an expiry. |
| **Provider response deadline** | 24 hours by default, changeable by you. |
| **Bachi Credit** | **Removed from V1.** Refunds go to the original payment method. Platform credit moves to the V2 list. |
| **Rescheduling** | Never resets the cancellation clock — eligibility stays anchored to the original event date. |
| **Unknown tax jurisdiction** | Block the booking and alert Bachi. Never a silent $0 tax. |

### Travel

| Decision | What we're building |
|---|---|
| **Travel fee** | The customer pays the provider's disclosed travel fee — free radius, flat fee, per-mile, or a custom quote. **No cap and no receipt requirement** applies to it. |
| **At-cost reimbursements** | Parking, tolls, ferry tickets are handled separately, with receipt requirements and sensible per-booking limits. |
| **Fee bases** | Genuine reimbursements are outside both the 15% and the 5%. |
| **Travel refunds** | If the service doesn't happen, travel charges refund too — with an admin override for genuinely non-refundable costs already incurred (a booked ferry ticket), recorded with the reason and the evidence. |
| **Tax on travel** | Pending your CPA. Configurable either way. |

### Provider cancellations, losses, and who pays for them

| Decision | What we're building |
|---|---|
| **Provider cancels** | Booking goes into the replacement/refund flow. Customer chooses a full refund or a Bachi-assisted replacement. A replacement candidate **accepts before the customer sees them**. If no replacement is secured by the deadline, the customer is refunded. |
| **Provider penalty** | None in V1 beyond flagging, tracking cancellation rates, suspending repeat offenders, and any legally permitted recovery of provider-caused costs. |
| **Provider-caused costs** | The capability to adjust a provider's balance and recover costs is built — but **nothing is deducted automatically**. Each case is an admin determination, pending your attorney's confirmation of what's permitted. |
| **Chargebacks** | Any unpaid payout on the affected booking is held automatically. Evidence pack assembled for you. **The loss is not automatically assigned to the provider** — you determine the allocation. |
| **Bachi's own errors** | Bachi-funded by definition, tracked as their own line so you can see what your mistakes cost. |
| **Goodwill** | Bachi-funded by default, never taken from a provider unless you determine they were responsible. |
| **Waived commission** | Recorded as a Bachi-funded adjustment so reporting stays accurate. |
| **Admin permissions** | Two tiers. **Elevated is always required** for payout overrides and manual releases (any amount), fee and policy changes, account termination, publishing legal documents, and admin user management. Two amount-based triggers, both configurable at any time: refunds of **$1,000 or more**, and provider balance adjustments of **$500 or more** (in either direction). A dispute resolution is elevated if it crosses either trigger. |

### Terms, insurance, and records

| Decision | What we're building |
|---|---|
| **Terms updates** | Confirmed bookings keep the version accepted at the time. You classify each new version material (re-acceptance required before accepting new bookings) or minor. Providers still complete existing bookings and get paid regardless. |
| **Acceptance records** | Versioned documents with a full audit trail, as planned. Customers accept customer terms plus the booking/cancellation terms; providers accept Provider Terms. |
| **Insurance** | Per-category requirements and expiration monitoring as planned. |

---

## What's Still Open

Two categories, both waiting on your advisors rather than on a decision from you. With **one exception**, everything they touch is built **configurable**, so the answers land as settings changes rather than development work. The exception is backup withholding (C6b) — it changes what a provider is paid, so a "yes" there means payout-engine work that isn't in the current estimate and would be scoped separately. There's a detailed note on it below, including a smaller alternative if the answer turns out to be narrow.

### Your CPA (meeting Monday)

| # | Item |
|---|---|
| C1 | Tax classification for each service category — Chef, DJ, Bartender, Photographer, Waitstaff. |
| C2 | Tax treatment of the 5% service fee, travel fees, at-cost reimbursements, tips, and the other charge types. |
| C3 | Which states/jurisdictions Bachi needs to register in. |
| C4 | Gross vs. net revenue recognition. |
| C5 | 1099-K vs. 1099-NEC responsibility under the Stripe Connect structure. **Worth asking early** — the $600 threshold would mean collecting tax details from most of your provider base, which changes what provider onboarding must capture. |
| C6 | What tax information Bachi must collect from providers. Onboarding collects entity type, legal name, taxpayer ID, and business address, verified against IRS records through Stripe (Step 11). For the CPA: whether a **signed W-9** must also be retained on file. |
| C6b | **Backup withholding** — see the note below. The one item on this list that would add development work rather than a settings change. |
| C7 | Whether flat/per-mile travel fees should be commissionable. The switch is already built, defaulted off. |
| C8 | Which **states** require 1099 filing, and the state registration or withholding ID for each — Stripe asks for these up front in its filing flow, so they're worth collecting alongside C3. |
| C9 | How long provider tax records and transaction-level financial records must be retained. |

Nothing here is hard-coded pending those answers — C6b is the one that would add work rather than a setting.

#### The backup withholding question (C6b), in detail

**What it is.** An IRS rule requiring whoever pays a contractor to hold back 24% of the payment and send it to the IRS instead, when that contractor's taxpayer ID is missing or doesn't match IRS records. It exists so income can't disappear behind a bad tax ID.

**Why we think the answer is likely no — and the reasoning we'd like the CPA to confirm rather than assume.** Withholding applies to a *payment*. Bachi's design blocks the payment: a provider whose tax information hasn't been supplied and verified has payouts disabled by Stripe once they reach $600 in charges, which is the same point the 1099 obligation begins. Money doesn't leave the platform to a provider with unverified tax details, so there is nothing to withhold from.

Worth being precise about what that gate does and doesn't do, because it's easy to overstate:

- It blocks **payouts**, not bookings. A provider can be approved, listed, and taking bookings while their Stripe payout setup is incomplete — their money simply sits until it's resolved. That's deliberate: it keeps a provider's sales moving while paperwork catches up.
- It is separate from Bachi's own approval queue. Admin approval reviews the application — profile, insurance, category details — not the accuracy of a tax ID.

**The case that survives the argument.** A taxpayer ID can be accepted at onboarding and only later turn out to be wrong: Bachi files the provider's 1099 in January, the IRS fails to match it, and sends Bachi a notice (a CP2100) months afterwards. At that point the provider has been paid all year and is still earning, and the payout gate — which ran and passed at onboarding — never sees it. That is the scenario to put to the CPA specifically.

**The question worth asking, phrased narrowly:** *given that payouts are blocked until Stripe has verified a provider's name, taxpayer ID and address, is backup withholding still in scope — and specifically, what is required if we receive a CP2100 notice about a provider who has already been paid?*

**If the answer is "only in that after-the-fact case," there is a cheap way to handle it.** Rather than building withholding into the payout engine, Bachi adds a third reason a payout can be held — alongside the two that already exist, incomplete identity verification and missing tax information — triggered when the IRS flags a mismatch, and cleared when the provider corrects their details. No payment made means nothing to report and nothing to withhold. That is a small addition to machinery already being built, not payout-engine work, and it would keep this item out of scope permanently. Whether holding payment is acceptable in place of withholding is the CPA's call.

### Your attorney / insurance advisor

| # | Item |
|---|---|
| D1 | Legality of the Stripe Connect / payment-holding structure as designed. |
| D2 | Independent-contractor structure. |
| D3 | Insurance requirements per category — coverage types, limits, certificates of insurance, additional-insured requirements, what happens on expiry, and what (if anything) customers are told. |
| D4 | Final wording for Customer Terms, Provider Terms, the Booking Agreement, and the Privacy Policy — including the 18+ requirement and language stating Bachi collects and remits sales tax. |
| D5 | Cancellation and refund language. |
| D6 | Provider deductions and negative balances — what Bachi may recover, and when. |
| D7 | Chargeback loss allocation between Bachi and the provider. |
| D8 | Anti-circumvention provisions. |
| D9 | Privacy and record-retention requirements. |
| D10 | Marketplace, payment, food-service, alcohol, employment, and any other regulatory issues in your launch markets. |
| D11 | How card processing cost is presented, **if** you ever itemize it separately rather than absorbing it into the service fee. Our recommendation avoids the question entirely. |

Insurance expiry consequences (warn, block new bookings, or suspend) sit with your attorney/insurance advisor under D3. Our default while that's outstanding is **warn-and-flag per category**, because auto-suspending a provider who has confirmed upcoming bookings is a business call rather than something software should decide on its own.

Everything else from your notes is written into the specification above.
