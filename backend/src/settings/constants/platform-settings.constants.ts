/** Fees & limits › Fees. Percentages of the amounts they apply to. */
export interface FeeSettings {
  /** Kept by Bachi from the provider's commissionable lines. */
  providerCommissionPercent: number;
  /** Added to the customer's total. */
  customerServiceFeePercent: number;
}

/**
 * Every settings group, saved together as one version. Other groups arrive
 * with their features; a stored version without a group reads the defaults.
 */
export interface PlatformSettingsValues {
  fees: FeeSettings;
}

/**
 * The code defaults: the same values as version 1, "Starting values",
 * written by the migration that creates `platform_settings_versions`. Used
 * when the table is empty and for any group a stored version lacks.
 */
export const DEFAULT_SETTINGS: Readonly<PlatformSettingsValues> = Object.freeze(
  {
    fees: Object.freeze({
      providerCommissionPercent: 8,
      customerServiceFeePercent: 7,
    }),
  },
);

export const STARTING_VALUES_NOTE = 'Starting values';

/** Read as version 0: nothing stored yet. */
export const CODE_DEFAULTS_NOTE = 'Code defaults';

/** Hours a provider has to accept or decline a booking request. A constant, not a setting. */
export const BOOKING_RESPONSE_HOURS = 24;
