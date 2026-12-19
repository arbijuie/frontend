import type { ConfigResponse } from "../api/types";
import type { RunbookPreferenceValue } from "../api/me-preferences";
import type { Draft } from "./configDraft";

/**
 * Shared helpers for personal runbook values (preset + runbook_overrides).
 * Used by Settings personal editors and Deals Runtime Knobs — same numeric model.
 */

export function isRunbookPreferenceValue(value: unknown): value is RunbookPreferenceValue {
  return typeof value === "number" || typeof value === "boolean";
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

export function buildProfileOverridePayload(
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
