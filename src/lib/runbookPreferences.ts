/**
 * Personal runbook preferences — single draft/PATCH helper for Style (ARB-28)
 * and Deals expert knobs (ARB-30).
 *
 * Writes go to `PATCH /me/preferences` only:
 *   `{ preset, runbook_overrides }`
 * Effective values come from `/me/preferences.effective_runbook_values`.
 *
 * Shared defaults (operator everyone) stays on `PATCH /config` via
 * `configDraft` / SettingsScreenerPanel — do not route Deals edits there.
 *
 * Field ownership:
 * - Deals layer 1 (`DEALS_LAYER1_FIELDS`): score / hold / order / slip /
 *   max diff APR — edited on Deals → For experts (plus style presets there).
 * - Style: meaning groups excluding Deals layer 1.
 * - Shared defaults: full operator set via `/config`.
 */

import type { ConfigPresetName, ConfigResponse } from "../api/types";
import type {
  MePreferencesResponse,
  MePreferencesUpdateRequest,
  RunbookPreferenceValue,
} from "../api/me-preferences";
import type { Draft } from "./configDraft";
import { hasInvalidDraftValues } from "./configDraft";
import { PERSONAL_FEED_IGNORED_FIELDS } from "./settingsLabels";

export type { RunbookPreferenceValue, Draft };
export type RunbookPresetName = ConfigPresetName;

/** Preference fields Deals / Style may PATCH. */
export type RunbookPreferencesPatch = Pick<
  MePreferencesUpdateRequest,
  "preset" | "runbook_overrides"
>;

export function isRunbookPreferenceValue(value: unknown): value is RunbookPreferenceValue {
  return typeof value === "number" || typeof value === "boolean";
}

/** Editable personal fields: those with numeric/boolean effective values. */
export function editableRunbookFields(preferences: MePreferencesResponse): string[] {
  return preferences.runbook_config_fields.filter((field) =>
    isRunbookPreferenceValue(preferences.effective_runbook_values[field])
  );
}

export function buildDraftFromRunbookValues(
  values: Record<string, RunbookPreferenceValue>,
  editableFields: string[]
): Draft {
  const draft: Draft = {};
  for (const field of editableFields) {
    const value = values[field];
    if (typeof value === "boolean") {
      draft[field] = value;
      continue;
    }
    if (typeof value === "number") {
      draft[field] = String(value);
    }
  }
  return draft;
}

/** Parse a draft value. Empty strings are invalid (`Number("")` must not become 0). */
export function parseDraftPreferenceValue(value: string | boolean): RunbookPreferenceValue | null {
  if (typeof value === "boolean") {
    return value;
  }
  const normalized = value.trim();
  if (normalized.length === 0) {
    return null;
  }
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Base values for a personal profile: selected preset fields, else live shared
 * config (when preset is null / field missing from the preset).
 */
export function buildRunbookBaseValues(
  config: ConfigResponse,
  editableFields: string[],
  presetValues: Record<string, RunbookPreferenceValue> | null
): Record<string, RunbookPreferenceValue> {
  const baseValues: Record<string, RunbookPreferenceValue> = {};

  for (const field of editableFields) {
    const presetValue = presetValues ? presetValues[field] : undefined;
    if (isRunbookPreferenceValue(presetValue)) {
      baseValues[field] = presetValue;
      continue;
    }
    const raw = config[field as keyof ConfigResponse];
    if (isRunbookPreferenceValue(raw)) {
      baseValues[field] = raw;
    }
  }

  return baseValues;
}

/** Diff draft vs preset/runtime base into `runbook_overrides`. */
export function buildRunbookOverridePayload(
  draft: Draft,
  editableFields: string[],
  baseValues: Record<string, RunbookPreferenceValue>
): { overrides: Record<string, RunbookPreferenceValue>; invalidFields: string[] } {
  const overrides: Record<string, RunbookPreferenceValue> = {};
  const invalidFields: string[] = [];

  for (const field of editableFields) {
    const raw = draft[field];
    if (raw === undefined) {
      continue;
    }
    const parsed = parseDraftPreferenceValue(raw);
    if (parsed === null) {
      invalidFields.push(field);
      continue;
    }
    const current = baseValues[field];
    if (current === undefined || typeof current !== typeof parsed || current !== parsed) {
      overrides[field] = parsed;
    }
  }

  return { overrides, invalidFields };
}

/** @deprecated Prefer `buildRunbookOverridePayload` — same implementation. */
export const buildProfileOverridePayload = buildRunbookOverridePayload;

/**
 * Build `{ preset, runbook_overrides }` for `PATCH /me/preferences`.
 * Style Save and Deals knobs must both use this — no parallel draft logic.
 */
export function buildPreferencesPatchFromDraft(
  draft: Draft,
  editableFields: string[],
  presetBaseValues: Record<string, RunbookPreferenceValue>,
  selectedPreset: RunbookPresetName | null
): { patch: RunbookPreferencesPatch; invalidFields: string[] } {
  const { overrides, invalidFields } = buildRunbookOverridePayload(
    draft,
    editableFields,
    presetBaseValues
  );
  return {
    patch: { preset: selectedPreset, runbook_overrides: overrides },
    invalidFields,
  };
}

/**
 * Stored overrides of the fields hidden from Style. Changing the style preset keeps these;
 * only an explicit reset clears them.
 */
export function preservedHiddenOverrides(
  preferences: Pick<MePreferencesResponse, "runbook_overrides"> | null | undefined
): Record<string, RunbookPreferenceValue> {
  const preserved: Record<string, RunbookPreferenceValue> = {};
  for (const field of PERSONAL_FEED_IGNORED_FIELDS) {
    const value = preferences?.runbook_overrides?.[field];
    if (isRunbookPreferenceValue(value)) {
      preserved[field] = value;
    }
  }
  return preserved;
}

/**
 * Resolve preset values from preferences for a selected preset key
 * (or null → no preset base).
 */
export function presetValuesForSelection(
  preferences: MePreferencesResponse,
  selectedPreset: RunbookPresetName | null
): Record<string, RunbookPreferenceValue> | null {
  if (selectedPreset === null) {
    return null;
  }
  const values = preferences.runbook_presets[selectedPreset];
  return values ? (values as Record<string, RunbookPreferenceValue>) : null;
}

/**
 * Display base: preset/runtime plus saved overrides when the user has not
 * switched away from the saved preset in the draft.
 */
export function buildEffectiveDisplayValues(
  config: ConfigResponse,
  preferences: MePreferencesResponse,
  editableFields: string[],
  selectedPreset: RunbookPresetName | null,
  includeSavedOverrides: boolean
): Record<string, RunbookPreferenceValue> {
  const base = buildRunbookBaseValues(
    config,
    editableFields,
    presetValuesForSelection(preferences, selectedPreset)
  );
  if (includeSavedOverrides) {
    for (const field of editableFields) {
      const overrideValue = preferences.runbook_overrides[field];
      if (isRunbookPreferenceValue(overrideValue)) {
        base[field] = overrideValue;
      }
    }
  }
  return base;
}

/** Compact Deals expert knobs that map 1:1 to runbook preference fields. */
export type RuntimeKnobField =
  | "min_score_bps"
  | "expected_hold_hours"
  | "default_order_size_usd"
  | "max_entry_slippage_bps"
  | "max_reasonable_apr";

export type RuntimeKnobDef = {
  field: RuntimeKnobField;
  shortLabel: string;
  /** Optional leading affix (e.g. `$`). */
  prefix?: string;
  /** Optional trailing unit (e.g. `bps`). */
  suffix?: string;
};

export const RUNTIME_KNOB_FIELDS: readonly RuntimeKnobDef[] = [
  { field: "min_score_bps", shortLabel: "score", suffix: "bps" },
  { field: "expected_hold_hours", shortLabel: "hold", suffix: "h" },
  { field: "default_order_size_usd", shortLabel: "order", prefix: "$" },
  { field: "max_entry_slippage_bps", shortLabel: "slip", suffix: "bps" },
  { field: "max_reasonable_apr", shortLabel: "max diff APR", suffix: "%" },
];

export const RUNTIME_KNOB_FIELD_KEYS: readonly RuntimeKnobField[] = RUNTIME_KNOB_FIELDS.map(
  (knob) => knob.field
);

/**
 * First settings layer — owned by Deals expert Runtime Knobs.
 * Style must not render these as editable fields.
 */
export const DEALS_LAYER1_FIELDS = RUNTIME_KNOB_FIELD_KEYS;

export type DealsLayer1Field = RuntimeKnobField;

const DEALS_LAYER1_SET = new Set<string>(DEALS_LAYER1_FIELDS);

export function isDealsLayer1Field(field: string): boolean {
  return DEALS_LAYER1_SET.has(field);
}

/** Drop Deals-owned knobs from a Style editable field list. */
export function withoutDealsLayer1Fields(fields: readonly string[]): string[] {
  return fields.filter((field) => !DEALS_LAYER1_SET.has(field));
}

/**
 * Effective numeric values driving the Deals board: personal effective_runbook_values
 * when present, otherwise live /config for the knob fields.
 */
export function resolveRuntimeKnobValues(
  config: ConfigResponse,
  effectiveRunbookValues?: Record<string, RunbookPreferenceValue> | null
): Record<RuntimeKnobField, number> {
  const values = {} as Record<RuntimeKnobField, number>;
  for (const field of RUNTIME_KNOB_FIELD_KEYS) {
    const fromPrefs = effectiveRunbookValues?.[field];
    if (typeof fromPrefs === "number") {
      values[field] = fromPrefs;
      continue;
    }
    const fromConfig = config[field as keyof ConfigResponse];
    values[field] = typeof fromConfig === "number" ? fromConfig : 0;
  }
  return values;
}

export { hasInvalidDraftValues };
