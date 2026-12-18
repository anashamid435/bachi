# Bachi — Entity Relationship Diagram

Reflects the MVP scope defined in `docs/requirements/`. V1 has one provider per checkout and payment. `BOOKING_PROVIDER_ALLOCATION` groups allocations under a booking so V2 can support a shared multi-provider checkout and payment (see [04-booking-system](./requirements/04-booking-system.md#multi-provider-booking-boundary)).

Money is modeled as **`BOOKING_LINE_ITEM` rows, not scalar totals on `BOOKING`**. Commission applies to some lines and not others (0% on tips, tax, and genuine travel reimbursements), the customer service fee has its own base, and tax treatment varies per line by jurisdiction and category — see [05-payments-and-payouts](./requirements/05-payments-and-payouts.md#price-breakdown-model-line-items).

```mermaid
erDiagram
    USER ||--o| PROVIDER_PROFILE : "has (if role=provider)"
    USER ||--o{ BOOKING : "books (as customer)"
    USER ||--o{ CUSTOM_QUOTE_REQUEST : "requests (as customer)"
    USER ||--o{ REVIEW : "writes"
    USER ||--o{ MESSAGE : "sends"
    USER ||--o{ NOTIFICATION : "receives"
    USER ||--o{ ADMIN_NOTIFICATION_READ : "reads alerts (as admin)"
    ADMIN_NOTIFICATION ||--o{ ADMIN_NOTIFICATION_READ : "read by each admin"
    USER ||--o{ PLATFORM_SETTINGS_VERSION : "saves (as elevated admin)"
    USER ||--o{ ADMIN_ACTION_LOG : "performs (as admin)"
    USER ||--o{ SAVED_ADDRESS : "saves (as customer)"
    USER ||--o{ TAX_REMITTANCE : "records (as admin)"
    USER ||--o{ ACCOUNT_FLAG : "flagged for review"

    PROVIDER_PROFILE ||--o{ SERVICE_PACKAGE : "offers"
    PROVIDER_PROFILE ||--o{ PROVIDER_MEDIA : "displays"
    PROVIDER_PROFILE ||--o{ PROVIDER_APPLICATION : "submits"
    USER ||--o{ IDENTITY_VERIFICATION : "tries Stripe Identity (providers)"
    PROVIDER_PROFILE ||--o{ CUSTOM_QUOTE_REQUEST : "is asked"
    PROVIDER_PROFILE ||--o{ BOOKING_PROVIDER_ALLOCATION : "fulfills"
    PROVIDER_PROFILE ||--o{ PAYOUT : "receives"
    PROVIDER_PROFILE ||--o{ PROVIDER_LEDGER_ENTRY : "accrues"

    PROVIDER_PROFILE ||--o{ PROVIDER_INSURANCE_POLICY : "documents"
    PROVIDER_PROFILE ||--o| PROVIDER_TRAVEL_POLICY : "sets"

    SERVICE_CATEGORY ||--|{ CATEGORY_FORM : "profile, package and booking forms"
    CATEGORY_FORM ||--|{ FORM_VERSION : "publishes immutable versions"
    CATEGORY_FORM ||--o| FORM_DRAFT : "unpublished edits"
    FORM_VERSION ||--o{ FORM_SUBCATEGORY : "profile form only"
    FORM_VERSION ||--o{ FORM_SECTION : "groups questions"
    FORM_VERSION ||--o{ FORM_FIELD : "asks"
    FORM_FIELD ||--o{ FORM_FIELD_OPTION : "offers choices"
    SERVICE_CATEGORY ||--o{ SERVICE_PACKAGE : "categorizes"
    SERVICE_CATEGORY ||--o{ CATEGORY_INSURANCE_REQUIREMENT : "requires"
    SERVICE_CATEGORY ||--o{ PROMO_CODE_CATEGORY_EXCLUSION : "excluded from"
    CATEGORY_INSURANCE_REQUIREMENT ||--o{ PROVIDER_INSURANCE_POLICY : "satisfied by"

    SERVICE_PACKAGE ||--o{ PACKAGE_ADDON : "offers"
    SERVICE_PACKAGE ||--o{ PACKAGE_MEDIA : "displays"
    SERVICE_PACKAGE ||--o{ PACKAGE_VERSION : "appends immutable versions"
    FORM_VERSION ||--o{ PACKAGE_VERSION : "checked against (package form)"
    USER ||--o{ FORM_VERSION : "publishes (as admin)"
    PACKAGE_VERSION ||--o{ RETAINED_FILE_REFERENCE : "retains gallery and category photos"
    FILE_OBJECT ||--o{ RETAINED_FILE_REFERENCE : "protected from deletion"
    SERVICE_PACKAGE ||--o{ BOOKING_PROVIDER_ALLOCATION : "booked as"

    CUSTOM_QUOTE_REQUEST ||--|{ CUSTOM_QUOTE_REVISION : "keeps immutable requirement revisions"
    CUSTOM_QUOTE_REQUEST ||--o{ CUSTOM_QUOTE_OFFER : "receives immutable quoted packages"
    CUSTOM_QUOTE_REVISION ||--o{ CUSTOM_QUOTE_OFFER : "answered by"
    CUSTOM_QUOTE_REQUEST ||--o{ CUSTOM_QUOTE_EVENT : "records history"
    USER ||--o{ CUSTOM_QUOTE_DRAFT : "keeps private drafts"
    CUSTOM_QUOTE_OFFER ||--o| BOOKING_PROVIDER_ALLOCATION : "accepted into (Plan 3)"

    BOOKING ||--o{ BOOKING_PROVIDER_ALLOCATION : "contains"
    BOOKING ||--o{ BOOKING_LINE_ITEM : "priced as"
    BOOKING ||--o{ TERMS_ACCEPTANCE : "records"
    CANCELLATION_POLICY_VERSION ||--o{ BOOKING : "locked by"
    BOOKING ||--o{ REPLACEMENT_REQUEST : "may need"
    BOOKING ||--o{ BOOKING_STATE_HISTORY : "transitions through"
    BOOKING ||--o{ CHANGE_ORDER : "modified by"
    BOOKING ||--o{ PAYMENT : "paid via"
    BOOKING ||--o| DISPUTE : "disputed via"
    BOOKING ||--o| REVIEW : "reviewed via"
    BOOKING ||--o{ CONVERSATION : "discussed in"
    BOOKING ||--o| PROMO_CODE_REDEMPTION : "discounted by"

    BOOKING_PROVIDER_ALLOCATION ||--o{ PAYOUT : "pays out via"

    BOOKING_LINE_ITEM ||--o{ REFUND_LINE : "refunded by"
    BOOKING_PROVIDER_ALLOCATION ||--o{ BOOKING_LINE_ITEM : "priced by"
    REFUND ||--o{ REFUND_LINE : "breaks down into"
    TAX_RULE ||--o{ BOOKING_LINE_ITEM : "rates"

    PLATFORM_FEE_CONFIG ||--o{ BOOKING_LINE_ITEM : "rates"
    CANCELLATION_POLICY_VERSION ||--o{ CANCELLATION_POLICY_TIER : "contains"

    LEGAL_DOCUMENT ||--o{ LEGAL_DOCUMENT_VERSION : "versioned as"
    LEGAL_DOCUMENT_VERSION ||--o{ TERMS_ACCEPTANCE : "accepted as"
    USER ||--o{ TERMS_ACCEPTANCE : "accepts"
    USER ||--o{ EMAIL_LOG : "receives"
    USER ||--o{ FILE_OBJECT : "uploads"
    USER }o--o| FILE_OBJECT : "shows as profile photo"
    USER ||--o{ NOTIFICATION_PREFERENCE : "sets"

    PAYMENT ||--o{ REFUND : "refunded by"
    PAYMENT ||--o{ CHARGEBACK : "reversed by"
    BOOKING_PROVIDER_ALLOCATION ||--o{ PROVIDER_LEDGER_ENTRY : "posts"

    DISPUTE ||--o{ DISPUTE_EVIDENCE : "supported by"

    CONVERSATION ||--o{ MESSAGE : "contains"
    MESSAGE ||--o| CIRCUMVENTION_FLAG : "flagged as"

    PROMO_CODE ||--o{ PROMO_CODE_REDEMPTION : "redeemed as"
    PROMO_CODE ||--o{ PROMO_CODE_CATEGORY_EXCLUSION : "excludes"
    PROMO_CODE ||--o{ PROMO_CODE_PROVIDER_EXCLUSION : "excludes"
    PROVIDER_PROFILE ||--o{ PROMO_CODE_PROVIDER_EXCLUSION : "excluded from"
    MARKET ||--o{ TAX_REGISTRATION : "registered in"
    TAX_REGISTRATION ||--o{ TAX_REMITTANCE : "remitted for"

    USER {
        uuid id PK
        enum role "customer | provider | admin"
        enum admin_permission_tier "standard | elevated; null unless role=admin"
        string email UK
        string phone "E.164; nullable; shared with a provider only per booking"
        uuid avatar_file_id FK "profile photo in FILE_OBJECT; nullable"
        string password_hash
        enum status "pending_verification | active | suspended | deactivated"
        datetime deactivated_at
        datetime created_at
    }

    SAVED_ADDRESS {
        uuid id PK
        uuid user_id FK
        string label
        string line1
        string city
        string region "2-letter US state"
        string postcode
        decimal latitude "nullable; set with longitude or not at all"
        decimal longitude "nullable"
        string place_id "Google place ID, nullable"
        timestamptz coordinates_fetched_at "Google coordinates, kept at most 30 days (follow-up)"
        timestamptz created_at
    }

    ACCOUNT_FLAG {
        uuid id PK
        uuid user_id FK
        enum reason "promo_abuse | account_takeover | safety | other"
        enum status "open | dismissed | actioned"
        text details
        uuid flagged_by_admin_id FK
        uuid resolved_by_admin_id FK
        text resolution_note
        datetime resolved_at
        datetime created_at
    }

    PROVIDER_PROFILE {
        uuid id PK
        uuid user_id FK
        string business_name
        string display_name "the name customers see"
        string location
        string blurb "one line under the name"
        text about
        int years_experience
        int response_time_hours
        jsonb category_slugs "active categories offered, primary first"
        jsonb service_areas
        jsonb specialities
        jsonb languages
        enum travel_charge_type "none | flat | per_mile"
        int travel_free_radius_miles
        decimal travel_charge_amount
        int max_travel_miles
        datetime profile_seeded_at "set when first values were copied from the approved application"
        jsonb availability
        enum application_status "draft | pending | changes_requested | approved | rejected — mirrors the newest application; sign-in requires approved"
        int identity_extra_tries "failed identity tries admins allowed beyond three"
        string stripe_connect_account_id
        boolean stripe_payouts_enabled
        enum payouts_blocked_reason "null | identity_verification | tax_information | restricted"
        enum tax_entity_type "individual | sole_proprietorship | single_member_llc | company"
        string tax_legal_name "name as filed with the IRS; may differ from business_name"
        string tax_id_last4 "last four only — the full TIN is held by Stripe, never by Bachi"
        enum tax_id_status "missing | provided | verified | mismatch"
        jsonb tax_address "1099 recipient address — line1, city, state, postal_code"
        datetime tax_info_collected_at
        string w9_document_url "null unless the CPA requires a signed W-9 on file"
        boolean is_featured
        datetime created_at
    }

    PROVIDER_APPLICATION {
        uuid id PK
        uuid provider_id FK
        string reference "BA-XX-XXXXX, set on submit; quoted to the provider"
        jsonb submitted_snapshot "service, packages, area and insurance sections, each saved as its step is left; frozen on submit"
        enum status "draft | pending | changes_requested | approved | rejected"
        text decision_reason "shown to provider on rejection or change request"
        uuid reviewed_by_admin_id FK
        datetime submitted_at
        datetime reviewed_at
    }

    PROVIDER_MEDIA {
        uuid id PK
        uuid provider_id FK
        enum type "avatar | photo | video"
        string file_url
        int display_order
    }

    SERVICE_CATEGORY {
        uuid id PK
        string slug "unique, permanent"
        string name
        text description
        string icon "glyph name from a fixed set"
        uuid image_file_id FK "optional; a category_image FILE_OBJECT"
        string tax_code "tax classification for this category — CPA-supplied, admin-editable; null = draft"
        boolean is_active
        int display_order
    }

    CATEGORY_FORM {
        uuid id PK
        uuid category_id FK
        enum kind "profile | package | booking; unique per category"
        int current_version
        datetime created_at
    }

    FORM_VERSION {
        uuid id PK
        uuid form_id FK
        int version "unique per form; rows are immutable (trigger)"
        jsonb settings "package form only: pricing types and default"
        string change_summary
        uuid published_by_admin_id FK
        datetime published_at
    }

    FORM_SUBCATEGORY {
        uuid id PK
        uuid form_version_id FK
        string node_id "stable across versions"
        string slug "permanent once published"
        string name
        text description
        boolean archived
        int position
    }

    FORM_SECTION {
        uuid id PK
        uuid form_version_id FK
        string node_id "stable across versions"
        string subcategory_node_id "profile form only"
        string title
        text description
        boolean archived
        int position
    }

    FORM_FIELD {
        uuid id PK
        uuid form_version_id FK
        string section_node_id
        string field_key "permanent; unique across a category's three forms"
        string label
        enum field_type "text | textarea | number | select | multiselect | boolean | date | tags | photos"
        boolean required
        boolean retired
        string hint
        string placeholder
        string unit
        int min_value
        int max_value
        string at_least_key
        boolean half_width
        boolean is_public
        string public_label
        boolean filterable "profile and package questions only"
        int position
    }

    FORM_FIELD_OPTION {
        uuid id PK
        uuid field_id FK
        string value "permanent"
        string label
        boolean retired
        int position
    }

    FORM_DRAFT {
        uuid id PK
        uuid form_id FK "one per form"
        int revision "optimistic concurrency"
        int base_version
        jsonb document "the whole form being edited"
        uuid updated_by_admin_id FK
        datetime updated_at
    }

    SERVICE_PACKAGE {
        uuid id PK
        uuid provider_id FK
        uuid category_id FK
        uuid current_version_id FK
        uuid source_application_id FK "optional import origin"
        string source_package_id "original application package ID"
        datetime created_at
    }

    PACKAGE_VERSION {
        uuid id PK
        uuid package_id FK
        int version "unique per package"
        int form_version "the category's package form version it was checked against"
        jsonb payload "name, summary, integer cents, flat/hourly/per_person, guest/hour/spend bounds, includes, answers to the package questions, gallery IDs, per-package add-ons"
        boolean active
        datetime archived_at
        jsonb validation_issues
        datetime created_at
    }

    RETAINED_FILE_REFERENCE {
        uuid id PK
        uuid file_id FK
        string source "package_version"
        uuid source_id "immutable package version ID"
    }

    MUTATION_KEY {
        uuid id PK
        uuid actor_id "no FK"
        string operation "e.g. booking.request"
        string key "Idempotency-Key header; unique with actor and operation"
        string payload_hash "sha256 of the body, keys sorted"
        jsonb result "the first answer, stored in the same transaction as the write"
        datetime created_at
    }

    PACKAGE_MEDIA {
        uuid id PK
        uuid package_id FK
        enum type "photo | video"
        string file_url
        int display_order
    }

    PACKAGE_ADDON {
        uuid id PK
        uuid package_id FK
        string name
        decimal price
        enum pricing_type "per_person | hourly | flat_rate"
        string tax_code "optional override; inherits the category's code when null"
    }

    TAX_CODE_DEFAULT {
        uuid id PK
        enum line_type "travel_fee | travel_reimbursement | platform_service_fee | tip"
        string tax_code
        int version
        uuid updated_by_admin_id FK
        datetime updated_at
    }

    MARKET {
        uuid id PK
        string name
        jsonb service_area "admin-defined city or service location"
        boolean is_active
        int version
        datetime effective_from
    }

    TAX_REGISTRATION {
        uuid id PK
        uuid market_id FK
        int version
        string jurisdiction "state / county / city code checked before tax calculation"
        boolean is_active
        datetime effective_from
        datetime effective_to
    }

    TAX_REMITTANCE {
        uuid id PK
        uuid registration_id FK
        date period_start
        date period_end
        decimal amount_remitted
        date remitted_on
        uuid recorded_by_admin_id FK
        datetime created_at
    }

    CUSTOM_QUOTE_REQUEST {
        uuid id PK
        uuid customer_id FK
        uuid provider_id FK
        string category_slug FK
        int form_version "the category's package form version when sent"
        uuid source_package_id FK "nullable; with source_package"
        jsonb source_package "public snapshot the customer adapted"
        enum status "requested | offered | changes_requested | renewal_requested | accepted | declined"
        int current_revision
        uuid latest_offer_id FK
        uuid accepted_offer_id FK
        jsonb accepted_snapshot "frozen agreement; not a booking or payment"
        datetime accepted_at
        datetime created_at
        datetime updated_at
    }

    CUSTOM_QUOTE_REVISION {
        uuid id PK
        uuid request_id FK
        int revision "unique per request"
        uuid author_id FK
        uuid based_on_offer_id FK
        jsonb payload "requirement items with stable IDs, event schedule, budget, notes, change note"
        datetime created_at
    }

    CUSTOM_QUOTE_OFFER {
        uuid id PK
        uuid request_id FK
        int sequence "offer revision N"
        uuid revision_id FK "the request revision it answers"
        int revision "trigger-checked against revision_id"
        uuid author_id FK
        int form_version "package form version the pricing rules came from"
        jsonb payload "scope answers, extras, exclusions, schedule, pricing, add-ons, travel, reimbursements, server breakdown"
        int total_cents
        datetime valid_until
        datetime created_at
    }

    CUSTOM_QUOTE_EVENT {
        uuid id PK
        uuid request_id FK
        uuid actor_id FK
        enum type "requested | request_updated | offered | offer_revised | changes_requested | renewal_requested | accepted | declined"
        int revision
        uuid offer_id FK
        text note
        datetime created_at
    }

    CUSTOM_QUOTE_DRAFT {
        uuid id PK
        uuid owner_id FK
        enum kind "request | offer"
        uuid provider_id FK
        uuid request_id FK "offer drafts only; one per quote"
        jsonb payload "private form state, at most 64 KB"
        jsonb based_on "offer drafts: revision and offer"
        int version "concurrency token"
        datetime created_at
        datetime updated_at
    }

    BOOKING {
        uuid id PK
        uuid customer_id FK
        date event_date "calendar date, for display and search"
        datetime event_start_at "event-local start; the anchor for cancellation-tier hours"
        jsonb location
        int guest_count
        jsonb custom_field_values "answers to category fields scoped to booking requests"
        text special_requests
        enum status "pending | confirmed | provider_arrived | in_progress | service_completed | completed | disputed | awaiting_replacement_choice | cancelled | provider_no_show | customer_no_show | refunded | partially_refunded"
        string arrival_pin
        int pin_attempt_count
        datetime arrival_confirmed_at
        datetime scheduled_end_at "event-local scheduled end; anchors auto-completion if the provider never marks complete"
        datetime service_completed_at "provider marked complete, or auto-set from scheduled_end_at — starts the 48h dispute window"
        datetime customer_confirmed_at "evidence only; does not shorten the window"
        datetime completed_at
        int dispute_window_hours "snapshotted from settings at confirmation; default 48"
        datetime dispute_window_closes_at "service_completed_at + dispute_window_hours"
        decimal customer_total "cached sum of line items — authoritative breakdown lives in BOOKING_LINE_ITEM"
        uuid cancellation_policy_version_id FK "snapshotted at confirmation"
        datetime tier_anchor_date "original event date — reschedule inside a penalty tier does not reset it"
        string event_timezone "tier hours are computed in event-local time"
        string tax_calculation_id "external calculator reference; reversed on refund, never recomputed"
        jsonb tax_address "event location used for sourcing"
        datetime created_at
    }

    BOOKING_LINE_ITEM {
        uuid id PK
        uuid booking_id FK
        uuid allocation_id FK "null for platform-level lines (service fee, discount)"
        enum type "service | addon | travel_fee | travel_reimbursement | tip | platform_service_fee | tax | discount | change_order"
        string label "customer-facing text"
        decimal amount "signed"
        boolean commissionable "provider commission applies to this line"
        boolean service_fee_base "counts toward the customer service fee base"
        boolean taxable "resolved per TAX_RULE at checkout"
        uuid tax_rule_id FK
        uuid fee_config_id FK "config row that produced the rate applied"
        decimal commission_rate_applied
        decimal commission_amount
        jsonb metadata "receipt refs for reimbursements, mileage, etc."
    }

    BOOKING_PROVIDER_ALLOCATION {
        uuid id PK
        uuid booking_id FK
        uuid provider_id FK
        uuid package_id FK
        decimal amount
        decimal commission_amount
        decimal commission_rate
        enum status "active | replaced | cancelled | refunded"
    }

    REPLACEMENT_REQUEST {
        uuid id PK
        uuid booking_id FK
        uuid original_allocation_id FK
        uuid replacement_allocation_id FK "set once the customer approves"
        uuid candidate_provider_id FK "admin-sourced; must accept before the customer sees it"
        enum status "awaiting_customer_choice | sourcing | candidate_accepted | approved | no_candidate | timed_out | refunded"
        datetime customer_choice_deadline
        datetime sourcing_deadline "24h before event"
        decimal price_delta
        boolean delta_absorbed_by_bachi
        uuid handled_by_admin_id FK
        datetime created_at
    }

    BOOKING_STATE_HISTORY {
        uuid id PK
        uuid booking_id FK
        string from_status
        string to_status
        uuid changed_by_user_id FK
        datetime changed_at
    }

    CHANGE_ORDER {
        uuid id PK
        uuid booking_id FK
        enum type "price | time | guest_count | venue | scope | overtime"
        jsonb before_value
        jsonb after_value
        decimal price_delta
        enum status "pending_approval | approved | declined"
        uuid proposed_by_user_id FK
        uuid approved_by_user_id FK
    }

    PAYMENT {
        uuid id PK
        uuid booking_id FK
        enum type "booking | addon | change_order | tip"
        decimal amount
        decimal processing_fee_amount "Stripe fee captured for net-revenue and absorbed-cost reporting"
        enum status "authorized | captured | succeeded | auth_cancelled | failed"
        datetime authorized_at
        datetime captured_at "null while awaiting provider acceptance"
        datetime auth_expires_at
        string stripe_payment_intent_id
        string stripe_charge_id
        string stripe_balance_transaction_id "source of the actual fee — null until the charge settles"
        decimal stripe_fee "actual processing fee charged by Stripe; never recomputed from a rate card"
        decimal net_amount "amount minus stripe_fee, as reported by Stripe"
        datetime created_at
    }

    REFUND {
        uuid id PK
        uuid payment_id FK
        decimal amount "sum of refund lines"
        decimal commission_refunded "sum of line-level commission reversed"
        enum trigger "customer_cancellation | provider_cancellation | admin_override | dispute_resolution"
        boolean policy_overridden "true = admin departed from the computed schedule"
        text reason
        uuid issued_by_admin_id FK
        string stripe_refund_id
        decimal stripe_fee_retained "processing fee Stripe keeps on this refund — a Bachi-absorbed cost, not recoverable"
    }

    REFUND_LINE {
        uuid id PK
        uuid refund_id FK
        uuid line_item_id FK
        decimal amount
        decimal commission_reversed
        decimal tax_reversed
    }

    CHARGEBACK {
        uuid id PK
        uuid payment_id FK
        decimal amount
        string stripe_dispute_id
        boolean is_inquiry "Amex/Discover pre-dispute phase — resolvable without a dispute fee"
        enum status "inquiry_open | open | evidence_submitted | won | lost"
        enum loss_allocation "unallocated | provider | bachi | other — admin determination, never automatic"
        decimal stripe_dispute_fee "charged on a formal dispute; not charged on an inquiry, and not returned on a win"
        text allocation_reason
        datetime evidence_due_at
        uuid handled_by_admin_id FK
        datetime created_at
    }

    PROVIDER_LEDGER_ENTRY {
        uuid id PK
        uuid provider_id FK
        uuid allocation_id FK
        enum type "earning | commission | payout | refund_clawback | chargeback_clawback | adjustment | tip"
        decimal amount "signed"
        boolean bachi_funded "true = Bachi absorbs, not a provider deduction — the default for any loss until admin determines otherwise"
        enum bachi_funded_reason "goodwill | bachi_error | absorbed_replacement_difference | waived_commission | unallocated_chargeback | other"
        uuid created_by_admin_id FK "required on clawbacks and adjustments — nothing posts against a provider automatically"
        text reason
        datetime created_at
    }

    PAYOUT {
        uuid id PK
        uuid allocation_id FK
        uuid provider_id FK
        enum type "booking | tip | adjustment"
        decimal amount
        enum status "pending | held | initiated | paid | failed"
        datetime eligible_at
        datetime initiated_at
        string stripe_transfer_id
    }

    DISPUTE {
        uuid id PK
        uuid booking_id FK
        uuid opened_by_user_id FK
        enum reason "no_show | late | left_early | not_as_described | incorrect_service | property_damage | safety | unauthorized_charge | other"
        enum status "open | under_review | resolved"
        enum priority "routine | escalated"
        enum resolution_type "full_payout | full_refund | partial_refund_partial_payout | replacement | commission_waived | other"
        text resolution_notes
        uuid resolved_by_admin_id FK
        datetime opened_at
        datetime resolved_at
    }

    DISPUTE_EVIDENCE {
        uuid id PK
        uuid dispute_id FK
        uuid submitted_by_user_id FK
        string file_url
        text statement
    }

    CONVERSATION {
        uuid id PK
        uuid booking_id FK
        uuid customer_id FK
        uuid provider_id FK
    }

    MESSAGE {
        uuid id PK
        uuid conversation_id FK
        uuid sender_id FK
        text body
        datetime sent_at
    }

    CIRCUMVENTION_FLAG {
        uuid id PK
        uuid message_id FK
        string matched_pattern
        enum status "flagged | dismissed | actioned"
        uuid reviewed_by_admin_id FK
    }

    REVIEW {
        uuid id PK
        uuid booking_id FK
        uuid customer_id FK
        int rating
        text body
        boolean posted_during_open_dispute "retained for moderation context"
        enum moderation_status "visible | removed"
    }

    PROMO_CODE {
        uuid id PK
        int version
        string code UK
        decimal max_discount
        decimal min_booking_amount
        int total_usage_limit
        int per_customer_usage_limit
        datetime expires_at
        boolean is_active
    }

    PROMO_CODE_CATEGORY_EXCLUSION {
        uuid id PK
        uuid promo_code_id FK
        uuid category_id FK
    }

    PROMO_CODE_PROVIDER_EXCLUSION {
        uuid id PK
        uuid promo_code_id FK
        uuid provider_id FK
    }

    PROMO_CODE_REDEMPTION {
        uuid id PK
        uuid promo_code_id FK
        uuid booking_id FK
        uuid customer_id FK
        decimal discount_applied
        enum status "active | revoked"
        uuid revoked_by_admin_id FK
        datetime revoked_at
    }

    PLATFORM_FEE_CONFIG {
        uuid id PK
        int version
        enum scope "global | category | provider"
        uuid scope_id FK "category_id or provider_id; null when global"
        decimal provider_commission_rate "default 0.15"
        decimal customer_service_fee_rate "default 0.05"
        boolean travel_fee_commissionable "flat/per-mile travel — CPA decision, default false"
        datetime effective_from
        datetime effective_to
        uuid created_by_admin_id FK
    }

    TAX_RULE {
        uuid id PK
        int version
        string jurisdiction "state / county / city code"
        uuid category_id FK "null = applies to all categories"
        enum applies_to "service | addon | travel_fee | travel_reimbursement | platform_service_fee | tip"
        boolean taxable
        decimal rate "null when delegated to external calculator"
        enum source "manual | stripe_tax | external_provider"
        datetime effective_from
        datetime effective_to
    }

    CANCELLATION_POLICY_VERSION {
        uuid id PK
        int version
        boolean is_active
        boolean service_fee_refundable_on_customer_cancel "false (client-confirmed) — the 5% is kept on every customer-cancellation tier"
        text notes
        uuid created_by_admin_id FK
        datetime effective_from
    }

    CANCELLATION_POLICY_TIER {
        uuid id PK
        uuid policy_version_id FK
        int min_hours_before_event "inclusive lower bound"
        int max_hours_before_event "exclusive upper bound; null = no upper bound"
        decimal customer_refund_percent
        decimal provider_compensation_percent "null = retained amount runs the normal 15% commission split (client-confirmed default)"
        boolean travel_fully_refundable "default true — the trip did not happen"
    }

    PROVIDER_TRAVEL_POLICY {
        uuid id PK
        uuid provider_id FK
        jsonb base_service_area "radius or named markets included at no charge"
        int free_radius_miles
        enum outside_area_mode "flat | per_mile | custom_quote | not_served"
        decimal flat_travel_fee
        decimal per_mile_rate
        int max_travel_miles
        boolean passes_through_reimbursements "parking / tolls / ferry billed at cost"
        jsonb declared_reimbursements "known fixed pass-throughs per market: ferry fare, tolls, venue parking"
    }

    CATEGORY_INSURANCE_REQUIREMENT {
        uuid id PK
        uuid category_id FK
        int version
        boolean required
        string coverage_type "e.g. general liability, liquor liability"
        decimal min_coverage_amount
        boolean document_required
        int expiry_warning_days "default 30"
        boolean blocks_approval "true = admin cannot approve without valid policy"
        enum expiry_enforcement "warn_and_flag | block_new_bookings | suspend"
    }

    PROVIDER_INSURANCE_POLICY {
        uuid id PK
        uuid provider_id FK
        uuid requirement_id FK
        string carrier_name
        string policy_number
        decimal coverage_amount
        date effective_date
        date expiration_date
        string document_url
        boolean names_bachi_additional_insured
        enum status "pending_review | approved | rejected | expiring_soon | expired | superseded"
        uuid supersedes_policy_id FK "renewal chain — prior policies are retained, never overwritten"
        uuid reviewed_by_admin_id FK
        datetime reviewed_at
    }

    LEGAL_DOCUMENT {
        uuid id PK
        string type "built-in: terms_of_service | privacy_policy | provider_terms | booking_agreement; custom: URL slug"
        string name "unique ignoring case"
        datetime archived_at "custom documents only; null = live"
    }

    LEGAL_DOCUMENT_VERSION {
        uuid id PK
        uuid document_id FK
        string version_label
        text body "immutable full text — never edited after publish"
        string content_hash "proves the text has not been altered since publication"
        boolean requires_reacceptance "material change vs notice-only"
        text change_summary "plain-language description shown on re-acceptance"
        datetime published_at
        boolean is_current
        uuid published_by_admin_id FK "null for the seeded first version"
    }

    TERMS_ACCEPTANCE {
        uuid id PK
        uuid user_id FK
        uuid document_version_id FK
        uuid booking_id FK "set for booking-specific acceptance"
        enum context "signup | provider_onboarding | checkout | booking_acceptance | reaccept_after_update"
        jsonb accepted_snapshot "material booking terms shown at the moment of acceptance"
        text rendered_document "booking agreement as displayed — stored, not regenerated later"
        string ip_address
        string user_agent
        datetime accepted_at
    }

    FILE_OBJECT {
        uuid id PK
        uuid owner_id FK
        enum purpose "profile_image | insurance_proof | dispute_evidence"
        string storage_key "private S3 key — never returned by the API"
        string mime_type "detected from the file's bytes"
        int size_bytes
        string checksum_sha256
        string original_name
        datetime created_at
        datetime deleted_at "soft delete; object kept until the retention rules"
    }

    ANALYTICS_EVENT {
        uuid id PK
        uuid event_id "domain event id — unique, so a redelivered job stores nothing new"
        string name "e.g. user.signed_up"
        int version "payload schema version"
        uuid actor_id "no FK — history outlives account changes"
        jsonb payload "ids and enums only, no personal data"
        datetime occurred_at
        datetime recorded_at
    }

    EMAIL_LOG {
        uuid id PK
        uuid user_id FK
        string template_key
        string to_address
        string provider_message_id
        enum status "queued | sent | delivered | bounced | complained | failed"
        enum bounce_type "soft | hard"
        jsonb payload
        datetime sent_at
    }

    NOTIFICATION_PREFERENCE {
        uuid id PK
        uuid user_id FK
        string category "new_message | event_reminder | review_request | ..."
        boolean email_enabled
        boolean is_mandatory "critical categories cannot be disabled"
    }

    PLATFORM_SETTINGS_VERSION {
        int version PK "1, 2, 3...; version 1 is Starting values"
        jsonb setting_values "every group, e.g. fees: providerCommissionPercent, customerServiceFeePercent"
        string note "why it changed"
        uuid saved_by_id FK "null for version 1"
        datetime created_at
    }

    ADMIN_NOTIFICATION {
        uuid id PK
        string kind "from admin-notification-kinds.ts"
        string source_key "unique: a repeated alert stores nothing"
        string title
        text body
        string href "admin panel path"
        enum section "needs_action | updates"
        enum audience "all | elevated"
        boolean urgent
        datetime created_at
    }

    ADMIN_NOTIFICATION_READ {
        uuid notification_id PK, FK
        uuid admin_id PK, FK
        datetime read_at
    }

    NOTIFICATION {
        uuid id PK
        uuid user_id FK
        string type
        jsonb payload
        boolean read
        datetime created_at
    }

    ADMIN_ACTION_LOG {
        uuid id PK
        uuid admin_id FK
        string action_type
        string target_entity
        uuid target_id
        jsonb before_state
        jsonb after_state
        datetime created_at
    }

    IDENTITY_VERIFICATION {
        uuid id PK
        uuid user_id FK
        int attempt_number "unique per user"
        enum status "open | processing | verified | failed | canceled"
        string stripe_session_id "unique; null until Stripe creates it"
        string failure_code "Stripe last_error.code"
        string verified_first_name "only the name on the ID is kept"
        string verified_last_name
        datetime last_checked_at
        datetime decided_at
        datetime created_at
    }

    STRIPE_WEBHOOK_EVENT {
        uuid id PK
        string event_id "unique: a repeated delivery is a no-op"
        string type
        datetime received_at
    }
```

## Notes

- Task 3 implementation: `SERVICE_PACKAGE`/`PACKAGE_VERSION` are `service_packages`/`package_versions`; add-on and package-media nodes represent embedded immutable payloads, not additional mutable tables. Custom quotes were replaced on 2026-10-11 (migration `1791400000000-ReplaceCustomQuotes`) by five tables: `custom_quote_requests`, immutable `custom_quote_revisions` and `custom_quote_offers`, append-only `custom_quote_events` and owner-only `custom_quote_drafts`, guarded by triggers. Plan 3 converts the accepted snapshot into a normal booking allocation (`bookings.quote_request_id` unique); acceptance creates no booking, payment or reservation.
- Travel policy currently lives on `provider_profiles` using the existing type/rate/free-radius/max-distance fields plus `travel_reimbursements` JSONB. The separate travel-policy entity remains a conceptual projection, not a duplicate persisted settings store. Offers freeze the applicable policy and separately priced lines.
- `retained_file_references` protects gallery/category-photo files against generic deletion. `mutation_keys` provides PostgreSQL transactional create/duplicate/request/offer deduplication independently of Redis. Four migrations numbered `1791291000000` through `1791291000003` implement Task 3.

- `FILE_OBJECT` is the reference other records hold for an upload (profile image, insurance proof, dispute evidence). Files are read only through short-lived signed links issued to the owner, an admin, or someone a domain rule lets in. `ANALYTICS_EVENT` is the server-side funnel and lifecycle history, written from typed domain events.
- Every category has three forms (`CATEGORY_FORM`): profile (subcategories → sections → questions), package and booking (sections → questions). Publishing writes an immutable `FORM_VERSION` with its `FORM_SUBCATEGORY`, `FORM_SECTION`, `FORM_FIELD` and `FORM_FIELD_OPTION` rows (trigger `catalog_reject_mutation()`); `FORM_DRAFT` holds one form's unpublished edits. Subcategory and section `node_id`s and question keys are stable across versions; questions and choices are retired and nodes archived, never removed. Categories are never deleted — deactivating hides them. Fixed package and booking fields are code, not stored.
- Stored answers name the form version they answered: `PROVIDER_PROFILE.category_details[slug]` and the application snapshot hold `{ formVersion, values }` (profile form); `PACKAGE_VERSION.form_version` with `payload.answers` and the snapshot's `formVersion` + `answers` (package form); `CUSTOM_QUOTE_REQUEST.form_version` and `CUSTOM_QUOTE_OFFER.form_version` (package form). `BOOKING.custom_field_values` stores future booking-form answers. Migration `1791510000000-ReadFormsDirectly` removed the old `category_schema_versions`, `category_fields`, `category_field_drafts` and `package_template_*` tables.
- V1 enforces exactly one active provider allocation per checkout and payment. `BOOKING_PROVIDER_ALLOCATION` preserves provider-level commission, payout, and refund records; V2 can group multiple providers under one shared payment — see [04-booking-system](./requirements/04-booking-system.md#multi-provider-booking-boundary) and [05-payments-and-payouts](./requirements/05-payments-and-payouts.md#multi-provider-payment-split).
- A provider account gets a `PROVIDER_PROFILE` and a `draft` `PROVIDER_APPLICATION` at signup. The listing is saved into the draft's `snapshot` section by section from the dashboard checklist (profile, packages, availability, insurance), in any order; each insurance certificate holds the id of its own private proof file. Category answers are stored with the schema version they were checked against. Submitting freezes the application as `pending`. At most one `draft` or `pending` application exists per provider. Rejected and changes-requested decisions both support a new copied draft while preserving prior history. Approval imports packages into the separate live catalog. `SERVICE_CATEGORY.requires_insurance` says whether a provider offering the category needs a certificate.
- `PROVIDER_APPLICATION` retains each submitted version, review decision, and reason. Provider and package media are separate galleries. `SERVICE_PACKAGE.description` remains general description; `whats_included` records the included items separately.
- `PLATFORM_SETTINGS_VERSION` (`platform_settings_versions`, built 15 December 2026) holds the admin-editable platform settings: one row per saved version holding every settings group, never updated or deleted (a trigger refuses UPDATE, DELETE and TRUNCATE). The migration writes version 1, "Starting values" (provider commission 8%, customer service fee 7%); the code defaults (`DEFAULT_SETTINGS`) are the same values and fill any group a version lacks. Other groups arrive with their features. Specialized configuration tables retain their own versions; every admin change also creates an `ADMIN_ACTION_LOG` entry. Confirmed bookings keep their snapshotted dispute window and fee/policy values. The provider's 24-hour response time is a code constant (`BOOKING_RESPONSE_HOURS`), not a setting.
- `ADMIN_NOTIFICATION` is one alert for the admin team, written in the same transaction as the decision it reports (`AdminNotificationsService.notify`); `source_key` is unique, so a retried job or webhook stores it once. Each row copies its kind's section, audience and urgent flag from the kinds catalogue. `ADMIN_NOTIFICATION_READ` records read state per admin.
- Built on Day 2 without foreign keys to `USER`, because accounts are migrated on Days 3–4: `ADMIN_NOTIFICATION_READ.admin_id` and `PLATFORM_SETTINGS_VERSION.saved_by_id` get theirs then. `MUTATION_KEY.actor_id` and `ANALYTICS_EVENT.actor_id` never get one. `dev_core_check_items` is a throwaway table behind the `/dev/core-check` routes and is not part of the model.
- `MARKET` controls service locations. `TAX_REGISTRATION` is Bachi's jurisdiction pre-check before tax calculation. `TAX_REMITTANCE` records tax paid, so collected, remitted, and outstanding amounts can be reported by jurisdiction and period.
- `PROMO_CODE_REDEMPTION` supports enforcing total and per-customer limits. Exclusion tables prevent use with excluded categories or providers.
- Revoking a fraudulent promo redemption preserves its history; linked accounts can be recorded in `ACCOUNT_FLAG` for admin review. `PAYMENT.processing_fee_amount` supports reporting unrecoverable Stripe fees after refunds.
- `REVIEW.booking_id` is unique: one review per completed booking. A review posted during an open dispute keeps that context for moderation. An allocation can produce a later tip payout after the booking payout.
- A provider decline or response timeout cancels the uncaptured `PAYMENT` authorization; neither creates a `REFUND`.
- `PAYOUT.eligible_at` is computed as `BOOKING.service_completed_at` + the booking's dispute window (48h default) — see [05-payments-and-payouts](./requirements/05-payments-and-payouts.md#payout-timing-locked-decision--client-confirmed-2026-09-01) — not copied from `booking.completed_at`.
- `BOOKING_LINE_ITEM` is the core of the fee/tax architecture. Every price component is a row carrying its own `commissionable`, `service_fee_base`, and `taxable` flags, so the 2026-08-27 fee rules (15% provider commission on service + paid add-ons; 0% on tips, tax, and genuine travel reimbursements) are _data_, not code. When the CPA rules on travel-fee and service-fee taxability, the change is a `TAX_RULE` / `PLATFORM_FEE_CONFIG` row — not a checkout rebuild.
- The **5% customer service fee is a `platform_service_fee` line item with `allocation_id = null`** — it is platform revenue, not a provider deduction, so it must never be netted out of `BOOKING_PROVIDER_ALLOCATION`. Gross platform fee for a booking = sum of `platform_service_fee` lines + sum of `BOOKING_LINE_ITEM.commission_amount`.
- `PLATFORM_FEE_CONFIG` is resolved most-specific-first at checkout (provider → category → global) and the resolved row id is stamped onto each line item, so a later rate change never rewrites historical bookings. **V1 seeds and exposes only the global row** — the `scope` column and resolution order exist so category/provider overrides are a settings screen later, not a migration.
- `CANCELLATION_POLICY_VERSION` is **snapshotted onto the booking at confirmation** (`BOOKING.cancellation_policy_version_id`). Admin editing the tiers changes future bookings only — same locked-at-confirmation principle as package price.
- **Service-fee refundability is keyed on who cancelled, not on the tier.** The client's decision is "the 5% is non-refundable when the _customer_ cancels, at every tier including the 100% one," so the flag sits on the policy version (`service_fee_refundable_on_customer_cancel`, default false) rather than on each tier. Provider-caused cancellations, replacement failures, and Bachi-blocked bookings always return the fee in full; a dispute resolution is admin's determination.
- **Event timing needs a time, not just a date.** `event_date` alone can't answer "is this inside 72 hours" or "when should the booking auto-complete," so the booking carries `event_start_at` and `scheduled_end_at` as event-local datetimes: the tier math runs against the start, the auto-completion fallback against the end plus a grace period. `event_date` stays for display, search, and the insurance-validity check.
- **Payout eligibility is a timestamp, not a status.** `PAYOUT.eligible_at = BOOKING.service_completed_at + dispute window` and is computed independently of the booking's status field, so a late customer confirmation, an auto-completion, or an admin state edit can't accidentally re-open or re-arm the clock. On a cancellation with a retained amount, `eligible_at` is set to the **original event date** instead.
- `REFUND.commission_refunded` exists specifically to implement the prorated-commission-on-refund decision — never assume commission is untouched by a refund. With line items, proration is computed **per `REFUND_LINE`**, because different lines carry different commission and tax treatment (a refund that returns a travel reimbursement reverses $0 of commission).
- `CATEGORY_INSURANCE_REQUIREMENT` + `PROVIDER_INSURANCE_POLICY` make insurance a per-category configuration rather than a universal rule. A scheduled job moves policies to `expiring_soon` / `expired` off `expiration_date` and notifies provider + admin. **Validity is checked against `BOOKING.event_date`, not the current date** — a policy expiring before a confirmed future event must flag that booking, not just the provider record.
- `LEGAL_DOCUMENT_VERSION` + `TERMS_ACCEPTANCE` give the audit trail the client asked for: who accepted, which version, when, in what context, and (for checkout) a snapshot of the material booking terms displayed at that moment.
- `LEGAL_DOCUMENT` holds four built-in documents, whose acceptance rules live in code, and admin-created documents (2026-10-12): published at `/legal/<slug>`, never accepted, archived rather than deleted once anything is published. See [legal documents design](./superpowers/specs/2026-10-12-legal-documents-admin-design.md).
- Tax classification resolves **line override → category (`SERVICE_CATEGORY.tax_code`, or `PACKAGE_ADDON.tax_code`) → global line-type default (`TAX_CODE_DEFAULT`)**. A category with a null `tax_code` cannot accept bookings — enforced at publish, not at checkout.
- `EMAIL_LOG` records every transactional send with the ESP message id and delivery status, so "we never got the email" is answerable from the admin panel.
- **No customer credit ledger in V1** (client decision 2026-09-01). Every monetary resolution — refund, goodwill, dispute outcome — returns to the **original payment method**. Platform credit is a V2 candidate ([13-v2-roadmap](./requirements/13-v2-roadmap.md)); adding it later is a new entity plus a line type, not a rework of these tables.
- `PROVIDER_LEDGER_ENTRY` is what makes negative provider balances and Bachi-funded adjustments representable. `bachi_funded = true` marks money Bachi absorbs (goodwill refund, waived commission, platform-error loss) so it never shows up as a provider deduction. Provider-side recoveries (`refund_clawback`, `chargeback_clawback`) are **admin-created only** — nothing posts against a provider automatically (client decision 2026-09-01, pending attorney confirmation of what may be deducted).
- `CHARGEBACK` is separate from `DISPUTE`: a dispute is customer-vs-provider inside Bachi, a chargeback is bank-initiated against the payment and can land after payout. Both can hold a payout; only a chargeback can produce a `chargeback_clawback`.
- **Stripe's fees are recorded, never recomputed** (added 2026-09-15 for the client's CPA). `PAYMENT.stripe_fee` / `net_amount` come from the charge's balance transaction; `REFUND.stripe_fee_retained` records the processing fee Stripe keeps on a refund; `CHARGEBACK.stripe_dispute_fee` records the dispute fee. A rate-card estimate would not tie to Stripe's own reporting — international cards, Connect pricing, and partial refunds all move the real number. These three fields are what make the "absorbed cost" reporting in [10-analytics-and-tracking](./requirements/10-analytics-and-tracking.md) sourceable rather than notional.
- **Provider tax identity lives on `PROVIDER_PROFILE`, but the TIN does not.** Bachi stores entity type, legal name, tax address, `tax_id_last4`, and `tax_id_status`; the full SSN/EIN stays with Stripe, which also performs IRS name/TIN matching ([14-external-dependencies §1.8](./requirements/14-external-dependencies-and-verification.md#18-provider-tax-information-w-9--tin-collection-under-accounts-v2--verified-2026-09-15-and-it-exposes-a-gap)). `tax_id_status` mirrors Stripe's own form states — `missing` / `provided` (platform-supplied, unverified) / `verified` / `mismatch` — so the admin view shows what the IRS will actually accept, not just what was entered.
- **Two addresses, two purposes.** `BOOKING.tax_address` is the _event_ location and drives tax sourcing; `PROVIDER_PROFILE.tax_address` is the provider's _business_ address and drives 1099 filing. State-level activity reporting reads both — it is not derivable from either alone.
- `PROVIDER_PROFILE.payouts_blocked_reason` exists so "payouts blocked" is actionable. Incomplete identity verification and missing tax information are different blockers with different fixes, and Stripe disables payouts for the second at $600 in charges.
- This ERD is scoped to Phase 1 (MVP). Phase 2 (AI assistant) is expected to read from `SERVICE_PACKAGE`, `PROVIDER_PROFILE`, and `REVIEW` rather than requiring new core entities — see [12-future-phase-ai-assistant](./requirements/12-future-phase-ai-assistant.md).
