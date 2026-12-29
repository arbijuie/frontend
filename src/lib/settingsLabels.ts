/**
 * Plain-English labels, help text, units and grouping for every editable runbook field.
 * Display & alerts → Style and Shared defaults share these.
 *
 * Keys strictly match `RUNBOOK_CONFIG_FIELDS` from `src/core/runbook.py` so
 * runbook patch payloads and preset keys stay untouched.
 */

export const FIELD_LABELS: Record<string, string> = {
  min_score_bps: "Minimum expected profit",
  min_volume_24h: "Minimum 24h market volume",
  min_open_interest: "Minimum open interest",
  min_persistence_hours: "Minimum rate streak",
  expected_hold_hours: "Expected hold time",
  default_order_size_usd: "Default deal size",
  max_entry_slippage_bps: "Max entry price slip",
  portfolio_usd: "Total account budget",
  max_position_pct: "Max share per deal",
  max_volume_fraction: "Max share of 24h volume",
  basis_weight: "Price gap weight in score",
  basis_entry_bps: "Price gap entry minimum",
  basis_exit_bps: "Price gap exit target",
  basis_max_hold_multiplier: "Price gap hold time multiplier",
  basis_funding_penalty_weight: "Funding penalty on price gap",
  basis_bonus_cap_bps: "Max price gap score bonus",
  basis_divergence_threshold_bps: "Wide price gap warning",
  max_basis_divergence_hours: "Max wide-gap duration",
  basis_expansion_penalty_bps_per_hour: "Widening gap penalty",
  cash_and_carry_entry_bps: "Spot-futures entry minimum",
  borrow_rate_apr: "Spot borrow cost",
  lending_yield_apr: "Idle cash lending yield",
  hold_window_instability_scale: "Rate instability hold reduction",
  stale_data_s: "Max price feed age",
  anti_churn_cooldown_s: "Re-entry wait time",
  anti_churn_score_multiplier: "Switch-deal profit multiplier",
  max_reasonable_apr: "Max trusted yearly rate",
  max_entry_adl_level: "Max auto-deleverage risk",
  require_isolated_margin: "Use isolated margin only",
  allow_unknown_margin_mode: "Allow unknown margin mode",
  correlation_threshold: "Coin correlation limit",
  max_correlated_positions: "Max similar open deals",
};

export const FIELD_HELP: Record<string, string> = {
  min_score_bps: "Lowest expected profit after costs to mark a deal ready (10 bps = 0.10%).",
  min_volume_24h: "Skip thinly traded coins whose 24-hour volume is below this dollar amount.",
  min_open_interest: "Skip coins with less open interest than this amount on either exchange.",
  min_persistence_hours:
    "How many hours a payout difference must stay positive before a deal can be ready.",
  expected_hold_hours: "How long you expect to hold a deal when estimating total funding income.",
  default_order_size_usd:
    "Dollar amount used when sizing a deal and estimating order book costs.",
  max_entry_slippage_bps:
    "Largest acceptable price slippage when entering a deal (10 bps = 0.10%).",
  portfolio_usd:
    "Total trading capital used to cap deal sizes. Set to 0 to disable budget sizing.",
  max_position_pct:
    "Maximum share of your account budget allowed in a single deal.",
  max_volume_fraction: "Caps deal size as a share of the coin's 24-hour market volume.",
  basis_weight: "How strongly the price difference between exchanges affects the deal score.",
  basis_entry_bps: "Minimum price gap required to enter a basis-convergence deal.",
  basis_exit_bps: "Target price gap where a basis-convergence deal is ready to close.",
  basis_max_hold_multiplier:
    "Extends the max hold window for basis deals relative to expected hold time.",
  basis_funding_penalty_weight:
    "How heavily unfavorable funding reduces a basis-convergence deal's score.",
  basis_bonus_cap_bps: "Upper cap on the extra score a favorable price gap can add.",
  basis_divergence_threshold_bps:
    "Gap size above which widening price divergence starts penalizing the score.",
  max_basis_divergence_hours:
    "Maximum hours a wide price gap may persist before blocking (0 = off).",
  basis_expansion_penalty_bps_per_hour:
    "Hourly score deduction when the price gap keeps moving against the deal.",
  cash_and_carry_entry_bps:
    "Minimum net edge needed to enter a spot-versus-futures cash-and-carry deal.",
  borrow_rate_apr: "Estimated annual borrowing cost subtracted from cash-and-carry income.",
  lending_yield_apr: "Estimated annual yield on idle collateral added to cash-and-carry returns.",
  hold_window_instability_scale:
    "Share cut from the assumed hold window when recent payout rates jump around (below 100%).",
  stale_data_s: "Pause screening a venue when its latest market update is older than this.",
  anti_churn_cooldown_s:
    "Cooldown after leaving a deal before switching again, to avoid fee churn.",
  anti_churn_score_multiplier:
    "How much better a new deal must be during cooldown to justify switching.",
  max_reasonable_apr: "Ignore extreme funding-rate outliers above this annual percentage.",
  max_entry_adl_level:
    "Block new entries when exchange auto-deleverage risk exceeds this level (0–5).",
  require_isolated_margin:
    "Keep each deal's margin separate so one position cannot drain your whole account.",
  allow_unknown_margin_mode:
    "Lets a Hyperliquid leg through when its margin mode cannot be read. Only matters while isolated margin is on.",
  correlation_threshold:
    "Treats two coins as moving together when their price correlation exceeds this level.",
  max_correlated_positions:
    "Limit how many correlated coins can be open at the same time (0 = no cap).",
};

export interface FieldUnit {
  /** Leading affix shown inside the input (e.g. `$`). */
  prefix?: string;
  /** Trailing unit shown inside the input (e.g. `bps`). */
  suffix?: string;
  /** Stored as a 0–1 fraction and edited as a percentage. */
  percentOfFraction?: boolean;
}

const USD: FieldUnit = { prefix: "$" };
const BPS: FieldUnit = { suffix: "bps" };
const HOURS: FieldUnit = { suffix: "h" };
const SECONDS: FieldUnit = { suffix: "s" };
const PERCENT_PER_YEAR: FieldUnit = { suffix: "%/yr" };
const MULTIPLIER: FieldUnit = { suffix: "×" };
const FRACTION: FieldUnit = { suffix: "%", percentOfFraction: true };

/**
 * Units shown inside the inputs. Drafts and payloads keep the stored value; only the
 * fraction fields are displayed as percentages (see `toDisplayValue` / `fromDisplayValue`).
 */
export const FIELD_UNITS: Record<string, FieldUnit> = {
  min_score_bps: BPS,
  min_volume_24h: USD,
  min_open_interest: USD,
  min_persistence_hours: HOURS,
  expected_hold_hours: HOURS,
  default_order_size_usd: USD,
  max_entry_slippage_bps: BPS,
  portfolio_usd: USD,
  max_position_pct: FRACTION,
  max_volume_fraction: FRACTION,
  basis_weight: MULTIPLIER,
  basis_entry_bps: BPS,
  basis_exit_bps: BPS,
  basis_max_hold_multiplier: MULTIPLIER,
  basis_funding_penalty_weight: MULTIPLIER,
  basis_bonus_cap_bps: BPS,
  basis_divergence_threshold_bps: BPS,
  max_basis_divergence_hours: HOURS,
  basis_expansion_penalty_bps_per_hour: { suffix: "bps/h" },
  cash_and_carry_entry_bps: BPS,
  borrow_rate_apr: PERCENT_PER_YEAR,
  lending_yield_apr: PERCENT_PER_YEAR,
  hold_window_instability_scale: FRACTION,
  stale_data_s: SECONDS,
  anti_churn_cooldown_s: SECONDS,
  anti_churn_score_multiplier: MULTIPLIER,
  max_reasonable_apr: { suffix: "%" },
  correlation_threshold: FRACTION,
};

/** Short inline notes for fields where 0 switches the limit off. */
export const FIELD_ZERO_NOTES: Record<string, string> = {
  portfolio_usd: "0 = off",
  max_position_pct: "0 = no cap",
  max_volume_fraction: "0 = no cap",
  max_basis_divergence_hours: "0 = off",
  max_correlated_positions: "0 = no cap",
  basis_bonus_cap_bps: "0 = no cap",
  max_reasonable_apr: "0 = no limit",
};

/**
 * Personal Style fields the personal Deals feed ignores. Anti-churn is skipped when the
 * personalized feed is recomputed, and the basis exit fields are read only by the backtest
 * replay from Shared defaults. Style hides them; any stored personal values are still saved.
 */
export const PERSONAL_FEED_IGNORED_FIELDS: readonly string[] = [
  "anti_churn_cooldown_s",
  "anti_churn_score_multiplier",
  "basis_exit_bps",
  "basis_max_hold_multiplier",
];

const PERSONAL_FEED_IGNORED_SET = new Set<string>(PERSONAL_FEED_IGNORED_FIELDS);

export function isPersonalFeedIgnoredField(field: string): boolean {
  return PERSONAL_FEED_IGNORED_SET.has(field);
}

/** Fields edited with a fixed set of choices. */
export const FIELD_CHOICES: Record<string, readonly string[]> = {
  max_entry_adl_level: ["0", "1", "2", "3", "4", "5"],
};

/**
 * Meaning-based field groups shared by Style and Shared defaults. Keys match
 * RUNBOOK_CONFIG_FIELDS. Style hides Deals layer-1 knobs (`min_score_bps`,
 * `expected_hold_hours`, `default_order_size_usd`, `max_entry_slippage_bps`,
 * `max_reasonable_apr`).
 */
export const DEAL_READINESS_FIELDS: readonly string[] = [
  "min_score_bps",
  "min_volume_24h",
  "min_open_interest",
  "min_persistence_hours",
  "stale_data_s",
  "max_reasonable_apr",
];

export const SIZING_CAPITAL_FIELDS: readonly string[] = [
  "default_order_size_usd",
  "portfolio_usd",
  "max_position_pct",
  "max_volume_fraction",
  "max_entry_slippage_bps",
  "expected_hold_hours",
];

export const RISK_SAFETY_FIELDS: readonly string[] = [
  "require_isolated_margin",
  "allow_unknown_margin_mode",
  "max_entry_adl_level",
  "correlation_threshold",
  "max_correlated_positions",
  "anti_churn_cooldown_s",
  "anti_churn_score_multiplier",
];

export const PRICE_GAP_FIELDS: readonly string[] = [
  "basis_weight",
  "basis_entry_bps",
  "basis_exit_bps",
  "basis_max_hold_multiplier",
  "basis_funding_penalty_weight",
  "basis_bonus_cap_bps",
  "basis_divergence_threshold_bps",
  "max_basis_divergence_hours",
  "basis_expansion_penalty_bps_per_hour",
  "hold_window_instability_scale",
];

export const CASH_AND_CARRY_FIELDS: readonly string[] = [
  "cash_and_carry_entry_bps",
  "borrow_rate_apr",
  "lending_yield_apr",
];

/** Every grouped runbook field. */
export const SPLIT_PERSONAL_FIELDS: readonly string[] = [
  ...DEAL_READINESS_FIELDS,
  ...SIZING_CAPITAL_FIELDS,
  ...RISK_SAFETY_FIELDS,
  ...PRICE_GAP_FIELDS,
  ...CASH_AND_CARRY_FIELDS,
];

export function fieldLabel(field: string): string {
  return FIELD_LABELS[field] ?? field;
}

export function fieldHelp(field: string): string | undefined {
  return FIELD_HELP[field];
}

export function fieldUnit(field: string): FieldUnit | undefined {
  return FIELD_UNITS[field];
}

export function fieldZeroNote(field: string): string | undefined {
  return FIELD_ZERO_NOTES[field];
}

/** Shift a decimal string by `places` without binary floating-point noise. */
function shiftDecimal(raw: string, places: number): string {
  const trimmed = raw.trim();
  const parsed = Number(trimmed);
  if (trimmed === "" || !Number.isFinite(parsed)) {
    return raw;
  }
  const [mantissa, exponent = "0"] = String(parsed).split("e");
  return String(Number(`${mantissa}e${Number(exponent) + places}`));
}

/** Stored draft value → value shown in the input. */
export function toDisplayValue(field: string, stored: string): string {
  return fieldUnit(field)?.percentOfFraction ? shiftDecimal(stored, 2) : stored;
}

/** Value typed in the input → stored draft value. */
export function fromDisplayValue(field: string, shown: string): string {
  return fieldUnit(field)?.percentOfFraction ? shiftDecimal(shown, -2) : shown;
}

export function formatSettingValue(value: number | boolean, field?: string): string {
  if (typeof value === "boolean") {
    return value ? "On" : "Off";
  }
  const unit = field ? fieldUnit(field) : undefined;
  if (!unit || !field) {
    return String(value);
  }
  const suffix = unit.suffix ? ` ${unit.suffix}` : "";
  return `${unit.prefix ?? ""}${toDisplayValue(field, String(value))}${suffix}`;
}
