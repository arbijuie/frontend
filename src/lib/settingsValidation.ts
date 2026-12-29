import type { Draft } from "./configDraft";
import { fieldLabel, toDisplayValue } from "./settingsLabels";

/**
 * Range limits for runbook fields, copied from the `Settings` validators in
 * arbijuie/backend `src/core/config.py` and the integer types in `ConfigUpdateRequest`.
 * Fields without a backend limit are absent. Values are in stored units.
 */
interface Range {
  min: number;
  minExclusive?: boolean;
  max?: number;
  maxExclusive?: boolean;
  integer?: boolean;
}

const NON_NEGATIVE: Range = { min: 0 };
const UNIT_FRACTION: Range = { min: 0, max: 1 };
const MAX_HOLD_HOURS = 24 * 30;

export const FIELD_RANGES: Record<string, Range> = {
  min_score_bps: { min: 0, max: 1000 },
  expected_hold_hours: { min: 0, minExclusive: true, max: MAX_HOLD_HOURS },
  default_order_size_usd: NON_NEGATIVE,
  max_entry_slippage_bps: NON_NEGATIVE,
  portfolio_usd: NON_NEGATIVE,
  max_position_pct: UNIT_FRACTION,
  max_volume_fraction: UNIT_FRACTION,
  basis_weight: NON_NEGATIVE,
  basis_entry_bps: NON_NEGATIVE,
  basis_exit_bps: NON_NEGATIVE,
  basis_max_hold_multiplier: { min: 0, minExclusive: true },
  basis_funding_penalty_weight: NON_NEGATIVE,
  basis_bonus_cap_bps: { min: 0, max: 1000 },
  basis_divergence_threshold_bps: NON_NEGATIVE,
  max_basis_divergence_hours: { min: 0, max: MAX_HOLD_HOURS },
  basis_expansion_penalty_bps_per_hour: NON_NEGATIVE,
  cash_and_carry_entry_bps: NON_NEGATIVE,
  borrow_rate_apr: NON_NEGATIVE,
  lending_yield_apr: NON_NEGATIVE,
  hold_window_instability_scale: { min: 0, max: 1, maxExclusive: true },
  max_reasonable_apr: NON_NEGATIVE,
  max_entry_adl_level: { min: 0, max: 5, integer: true },
  correlation_threshold: { min: 0, minExclusive: true, max: 1 },
  max_correlated_positions: { min: 0, integer: true },
};

function shown(field: string, value: number): string {
  return toDisplayValue(field, String(value));
}

function rangeMessage(field: string, range: Range): string {
  const low = range.minExclusive
    ? `more than ${shown(field, range.min)}`
    : `at least ${shown(field, range.min)}`;
  if (range.max === undefined) {
    return `Enter ${low}.`;
  }
  const high = range.maxExclusive
    ? `less than ${shown(field, range.max)}`
    : `at most ${shown(field, range.max)}`;
  return `Enter ${low} and ${high}.`;
}

/** Error for one stored numeric value, or null when it is in range. */
export function rangeError(field: string, value: number): string | null {
  const range = FIELD_RANGES[field];
  if (!range) {
    return null;
  }
  if (range.integer && !Number.isInteger(value)) {
    return "Enter a whole number.";
  }
  const tooLow = range.minExclusive ? value <= range.min : value < range.min;
  const tooHigh =
    range.max !== undefined && (range.maxExclusive ? value >= range.max : value > range.max);
  return tooLow || tooHigh ? rangeMessage(field, range) : null;
}

function numeric(draft: Draft, field: string): number | null {
  const raw = draft[field];
  if (typeof raw !== "string" || raw.trim() === "") {
    return null;
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Validation errors by field. `basis_exit_bps` must not exceed `basis_entry_bps`; when the
 * exit field is hidden (`exitHidden`), the error is reported on the entry field.
 */
export function draftErrors(
  draft: Draft,
  fields: readonly string[],
  { exitHidden = false }: { exitHidden?: boolean } = {}
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    if (typeof draft[field] === "boolean") {
      continue;
    }
    const value = numeric(draft, field);
    const error = value === null ? "Enter a valid number." : rangeError(field, value);
    if (error) {
      errors[field] = error;
    }
  }

  const entry = numeric(draft, "basis_entry_bps");
  const exit = numeric(draft, "basis_exit_bps");
  if (entry !== null && exit !== null && exit > entry) {
    if (exitHidden) {
      errors.basis_entry_bps ??= `Enter at least ${exit}, the stored ${fieldLabel("basis_exit_bps").toLowerCase()}.`;
    } else if (fields.includes("basis_exit_bps")) {
      errors.basis_exit_bps ??= `Enter at most ${entry}, the ${fieldLabel("basis_entry_bps").toLowerCase()}.`;
    }
  }
  return errors;
}

export function invalidDraftFields(
  draft: Draft,
  fields: readonly string[],
  options?: { exitHidden?: boolean }
): string[] {
  return Object.keys(draftErrors(draft, fields, options));
}
