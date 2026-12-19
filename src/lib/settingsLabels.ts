/**
 * Plain-English labels, one-line help text, and everyday vs advanced grouping
 * for every editable runbook field in Settings → Screener.
 *
 * Keys strictly match `RUNBOOK_CONFIG_FIELDS` from `src/core/runbook.py` so
 * runbook patch payloads and preset keys stay untouched.
 */

export const FIELD_LABELS: Record<string, string> = {
  min_score_bps: "Minimum expected profit (bps)",
  min_volume_24h: "Minimum 24h market volume ($)",
  min_open_interest: "Minimum open interest ($)",
  min_persistence_hours: "Minimum rate streak (hours)",
  expected_hold_hours: "Expected hold time (hours)",
  default_order_size_usd: "Default deal size ($)",
  max_entry_slippage_bps: "Max entry price slip (bps)",
  portfolio_usd: "Total account budget ($)",
  max_position_pct: "Max share per deal (0–1)",
  max_volume_fraction: "Max share of 24h volume",
  basis_weight: "Price gap weight in score",
  basis_entry_bps: "Price gap entry minimum (bps)",
  basis_exit_bps: "Price gap exit target (bps)",
  basis_max_hold_multiplier: "Price gap hold time multiplier",
  basis_funding_penalty_weight: "Funding penalty on price gap",
  basis_bonus_cap_bps: "Max price gap score bonus (bps)",
  basis_divergence_threshold_bps: "Wide price gap warning (bps)",
  max_basis_divergence_hours: "Max wide-gap duration (hours)",
  basis_expansion_penalty_bps_per_hour: "Widening gap penalty (bps/hour)",
  cash_and_carry_entry_bps: "Spot-futures entry minimum (bps)",
  borrow_rate_apr: "Spot borrow cost (%/year)",
  lending_yield_apr: "Idle cash lending yield (%/year)",
  hold_window_instability_scale: "Rate instability hold reduction",
  stale_data_s: "Max price feed age (seconds)",
  anti_churn_cooldown_s: "Re-entry wait time (seconds)",
  anti_churn_score_multiplier: "Switch-deal profit multiplier",
  max_reasonable_apr: "Max trusted yearly rate (%)",
  max_entry_adl_level: "Max auto-deleverage risk (1–5)",
  require_isolated_margin: "Use isolated margin only",
  allow_unknown_margin_mode: "Allow unknown margin mode",
  correlation_threshold: "Coin correlation limit (0–1)",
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
    "Maximum fraction of your account budget allowed in a single deal (e.g. 0.20 = 20%).",
  max_volume_fraction: "Caps deal size as a fraction of the coin's 24-hour market volume.",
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
    "Shortens the assumed hold window when recent payout rates jump around.",
  stale_data_s: "Pause screening a venue when its latest market update is older than this.",
  anti_churn_cooldown_s:
    "Cooldown after leaving a deal before switching again, to avoid fee churn.",
  anti_churn_score_multiplier:
    "How much better a new deal must be during cooldown to justify switching.",
  max_reasonable_apr: "Ignore extreme funding-rate outliers above this annual percentage.",
  max_entry_adl_level:
    "Block new entries when exchange auto-deleverage risk exceeds this level.",
  require_isolated_margin:
    "Keep each deal's margin separate so one position cannot drain your whole account.",
  allow_unknown_margin_mode:
    "Lets a Hyperliquid leg through when its margin mode cannot be read. Only matters while isolated margin is on.",
  correlation_threshold:
    "Treats two coins as moving together when their price correlation exceeds this number.",
  max_correlated_positions:
    "Limit how many correlated coins can be open at the same time (0 = no cap).",
};

/**
 * Meaning-based field groups (Settings layer 2). Keys match RUNBOOK_CONFIG_FIELDS.
 * Style imports these via `settingsModel.SETTINGS_MEANING_GROUPS` and hides Deals
 * layer-1 knobs (`min_score_bps`, `expected_hold_hours`, `default_order_size_usd`,
 * `max_entry_slippage_bps`, `max_reasonable_apr`). Shared defaults uses
 * `splitBasicAndExpertFields` over the same keys.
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

export const STRATEGY_TUNING_FIELDS: readonly string[] = [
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
  "cash_and_carry_entry_bps",
  "borrow_rate_apr",
  "lending_yield_apr",
];

/** Personal runbook fields owned by More groups 2–5 (not Shared defaults chrome). */
export const SPLIT_PERSONAL_FIELDS: readonly string[] = [
  ...DEAL_READINESS_FIELDS,
  ...SIZING_CAPITAL_FIELDS,
  ...RISK_SAFETY_FIELDS,
  ...STRATEGY_TUNING_FIELDS,
];

/**
 * Everyday fields shown first in the shared-defaults SplitFieldEditor.
 * Remaining runbook keys sit under collapsible "More filters" groups.
 */
export const BASIC_FIELDS: readonly string[] = [
  "min_score_bps",
  "default_order_size_usd",
  "portfolio_usd",
  "max_position_pct",
  "max_entry_slippage_bps",
  "expected_hold_hours",
  "min_volume_24h",
  "require_isolated_margin",
];

const BASIC_FIELD_SET = new Set<string>(BASIC_FIELDS);

export const EXPERT_FIELD_GROUPS: readonly { title: string; fields: readonly string[] }[] = [
  {
    title: "Market & liquidity filters",
    fields: ["min_open_interest", "min_persistence_hours", "max_volume_fraction", "stale_data_s"],
  },
  {
    title: "Switch cooldown (anti-churn)",
    fields: ["anti_churn_cooldown_s", "anti_churn_score_multiplier"],
  },
  {
    title: "Risk & safety limits",
    fields: [
      "max_reasonable_apr",
      "max_entry_adl_level",
      "allow_unknown_margin_mode",
      "correlation_threshold",
      "max_correlated_positions",
    ],
  },
  {
    title: "Price gap & strategy tuning",
    fields: [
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
      "cash_and_carry_entry_bps",
      "borrow_rate_apr",
      "lending_yield_apr",
    ],
  },
];

export function fieldLabel(field: string): string {
  return FIELD_LABELS[field] ?? field;
}

export function fieldHelp(field: string): string | undefined {
  return FIELD_HELP[field];
}

export function isBasicField(field: string): boolean {
  return BASIC_FIELD_SET.has(field);
}

export function formatSettingValue(value: number | boolean): string {
  return typeof value === "boolean" ? (value ? "On" : "Off") : String(value);
}

export function splitBasicAndExpertFields(editableFields: readonly string[]): {
  basicFields: string[];
  expertGroups: { title: string; fields: string[] }[];
} {
  const editableSet = new Set(editableFields);
  const basicFields = BASIC_FIELDS.filter((field) => editableSet.has(field));
  const expertEditable = editableFields.filter((field) => !BASIC_FIELD_SET.has(field));
  const categorized = new Set(EXPERT_FIELD_GROUPS.flatMap((group) => group.fields));
  const expertGroups = EXPERT_FIELD_GROUPS.map((group) => ({
    title: group.title,
    fields: group.fields.filter((field) => editableSet.has(field) && !BASIC_FIELD_SET.has(field)),
  })).filter((group) => group.fields.length > 0);

  const uncategorized = expertEditable.filter((field) => !categorized.has(field));
  if (uncategorized.length > 0) {
    expertGroups.push({ title: "Other expert settings", fields: uncategorized });
  }

  return { basicFields, expertGroups };
}
