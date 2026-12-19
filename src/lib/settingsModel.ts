/**
 * Three-layer Settings UI source (ARB-28 / ARB-30).
 *
 * Layer 1 — Presets: Careful / Balanced / Bold / Discovery (`PRODUCT_MODES`).
 * Layer 2 — Meaning groups (`SETTINGS_MEANING_GROUPS`).
 * Layer 3 — Individual fields (labels/help in `settingsLabels`).
 *
 * Personal preference draft + PATCH helpers live in `./runbookPreferences`
 * (`PATCH /me/preferences` only). Shared defaults (operator) stays on
 * `PATCH /config` via `./configDraft` — Deals must not write /config.
 */

import type { ConfigPresetName } from "../api/types";
import {
  DEAL_READINESS_FIELDS,
  RISK_SAFETY_FIELDS,
  SIZING_CAPITAL_FIELDS,
  STRATEGY_TUNING_FIELDS,
  SPLIT_PERSONAL_FIELDS,
  BASIC_FIELDS,
  EXPERT_FIELD_GROUPS,
  FIELD_LABELS,
  FIELD_HELP,
  fieldLabel,
  fieldHelp,
  formatSettingValue,
  splitBasicAndExpertFields,
} from "./settingsLabels";
import { PRODUCT_MODES, modeForPreset, type ProductMode } from "./productModes";
import { buildPresets, findMatchingPreset, type Preset } from "./presets";
import { editableFieldsFromConfig, buildDraftFromConfig } from "./configDraft";
import {
  type Draft,
  type RunbookPreferenceValue,
  type RunbookPreferencesPatch,
  type RunbookPresetName,
  buildDraftFromRunbookValues,
  buildPreferencesPatchFromDraft,
  buildRunbookBaseValues,
  buildRunbookOverridePayload,
  buildProfileOverridePayload,
  buildEffectiveDisplayValues,
  editableRunbookFields,
  hasInvalidDraftValues,
  isRunbookPreferenceValue,
  presetValuesForSelection,
} from "./runbookPreferences";

/** Meaning-based middle layer (Style and Deals knobs share these groups). */
export interface SettingsMeaningGroup {
  id: "deal-readiness" | "sizing-capital" | "risk-safety" | "strategy-tuning";
  title: string;
  fields: readonly string[];
}

export const SETTINGS_MEANING_GROUPS: readonly SettingsMeaningGroup[] = [
  { id: "deal-readiness", title: "Deal readiness", fields: DEAL_READINESS_FIELDS },
  { id: "sizing-capital", title: "Sizing & capital", fields: SIZING_CAPITAL_FIELDS },
  { id: "risk-safety", title: "Risk & safety", fields: RISK_SAFETY_FIELDS },
  { id: "strategy-tuning", title: "Strategy tuning", fields: STRATEGY_TUNING_FIELDS },
];

export type SettingsPresetName = ConfigPresetName;
/** @deprecated Use `RunbookPreferencesPatch` from `runbookPreferences`. */
export type SettingsPreferencesPatch = RunbookPreferencesPatch;

/** Filter meaning groups to fields present in an editable set. */
export function meaningGroupsForFields(
  editableFields: readonly string[]
): SettingsMeaningGroup[] {
  const editableSet = new Set(editableFields);
  return SETTINGS_MEANING_GROUPS.map((group) => ({
    ...group,
    fields: group.fields.filter((field) => editableSet.has(field)),
  })).filter((group) => group.fields.length > 0);
}

/** Fields in the editable set that are not in any meaning group. */
export function ungroupedEditableFields(editableFields: readonly string[]): string[] {
  const grouped = new Set(SETTINGS_MEANING_GROUPS.flatMap((group) => group.fields));
  return editableFields.filter((field) => !grouped.has(field));
}

export type { ProductMode, Preset, Draft, RunbookPreferenceValue, RunbookPreferencesPatch, RunbookPresetName };

export {
  PRODUCT_MODES,
  modeForPreset,
  buildPresets,
  findMatchingPreset,
  DEAL_READINESS_FIELDS,
  RISK_SAFETY_FIELDS,
  SIZING_CAPITAL_FIELDS,
  STRATEGY_TUNING_FIELDS,
  SPLIT_PERSONAL_FIELDS,
  BASIC_FIELDS,
  EXPERT_FIELD_GROUPS,
  FIELD_LABELS,
  FIELD_HELP,
  fieldLabel,
  fieldHelp,
  formatSettingValue,
  splitBasicAndExpertFields,
  // Personal prefs — prefer importing these from `./runbookPreferences` in Deals.
  buildDraftFromRunbookValues,
  buildPreferencesPatchFromDraft,
  buildRunbookBaseValues,
  buildRunbookOverridePayload,
  buildProfileOverridePayload,
  buildEffectiveDisplayValues,
  editableRunbookFields,
  isRunbookPreferenceValue,
  presetValuesForSelection,
  hasInvalidDraftValues,
  // Shared defaults /config only:
  editableFieldsFromConfig,
  buildDraftFromConfig,
};
