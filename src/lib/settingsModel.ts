/**
 * Three-layer Settings UI source (ARB-28 / ARB-30).
 *
 * Layer 1 — Deals expert knobs (`DEALS_LAYER1_FIELDS`): score / hold / order /
 *   slip / max diff APR, plus the same style presets.
 * Layer 2 — Style meaning groups (`SETTINGS_MEANING_GROUPS` minus layer 1).
 * Layer 3 — Shared defaults: full operator set in the same groups via `PATCH /config`.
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
  PRICE_GAP_FIELDS,
  CASH_AND_CARRY_FIELDS,
  SPLIT_PERSONAL_FIELDS,
  FIELD_LABELS,
  FIELD_HELP,
  fieldLabel,
  fieldHelp,
  formatSettingValue,
  isPersonalFeedIgnoredField,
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
  DEALS_LAYER1_FIELDS,
  isDealsLayer1Field,
  withoutDealsLayer1Fields,
} from "./runbookPreferences";

/** Meaning-based groups for Style and Shared defaults. Style UI drops Deals layer-1 knobs. */
export interface SettingsMeaningGroup {
  id: "deal-readiness" | "sizing-capital" | "risk-safety" | "price-gap" | "cash-and-carry";
  title: string;
  fields: readonly string[];
}

export const SETTINGS_MEANING_GROUPS: readonly SettingsMeaningGroup[] = [
  { id: "deal-readiness", title: "Deal readiness", fields: DEAL_READINESS_FIELDS },
  { id: "sizing-capital", title: "Sizing & capital", fields: SIZING_CAPITAL_FIELDS },
  { id: "risk-safety", title: "Risk & safety", fields: RISK_SAFETY_FIELDS },
  { id: "price-gap", title: "Price gap", fields: PRICE_GAP_FIELDS },
  { id: "cash-and-carry", title: "Cash & carry", fields: CASH_AND_CARRY_FIELDS },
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

/** Style middle layer: without Deals layer-1 knobs and fields the personal feed ignores. */
export function meaningGroupsForStyleFields(
  editableFields: readonly string[]
): SettingsMeaningGroup[] {
  return meaningGroupsForFields(
    withoutDealsLayer1Fields(editableFields).filter((field) => !isPersonalFeedIgnoredField(field))
  );
}

/** Fields in the editable set that are not in any meaning group. */
export function ungroupedEditableFields(editableFields: readonly string[]): string[] {
  const grouped = new Set(SETTINGS_MEANING_GROUPS.flatMap((group) => group.fields));
  return editableFields.filter((field) => !grouped.has(field));
}

/** Style-visible ungrouped fields (excludes Deals layer 1). */
export function ungroupedStyleFields(editableFields: readonly string[]): string[] {
  return withoutDealsLayer1Fields(ungroupedEditableFields(editableFields));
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
  PRICE_GAP_FIELDS,
  CASH_AND_CARRY_FIELDS,
  SPLIT_PERSONAL_FIELDS,
  FIELD_LABELS,
  FIELD_HELP,
  fieldLabel,
  fieldHelp,
  formatSettingValue,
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
  DEALS_LAYER1_FIELDS,
  isDealsLayer1Field,
  withoutDealsLayer1Fields,
  // Shared defaults /config only:
  editableFieldsFromConfig,
  buildDraftFromConfig,
};
