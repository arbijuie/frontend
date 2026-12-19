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
 */

import type { ConfigPresetName, ConfigResponse } from "../api/types";
import type {
  MePreferencesResponse,
  MePreferencesUpdateRequest,
  RunbookPreferenceValue,
} from "../api/me-preferences";
import type { Draft } from "./configDraft";
import { hasInvalidDraftValues } from "./configDraft";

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

function parseDraftPreferenceValue(value: string | boolean): RunbookPreferenceValue | null {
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

export { hasInvalidDraftValues };
