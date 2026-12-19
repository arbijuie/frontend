import { describe, expect, it } from "vitest";
import type { ConfigResponse } from "../api/types";
import type { MePreferencesResponse } from "../api/me-preferences";
import {
  buildDraftFromRunbookValues,
  buildEffectiveDisplayValues,
  buildPreferencesPatchFromDraft,
  buildRunbookBaseValues,
  editableRunbookFields,
  presetValuesForSelection,
} from "./runbookPreferences";

function makeConfig(): ConfigResponse {
  return {
    min_score_bps: 5,
    default_order_size_usd: 1000,
    runbook_config_fields: ["min_score_bps", "default_order_size_usd"],
    runbook_presets: {
      balanced: { min_score_bps: 8, default_order_size_usd: 1000 },
    },
  } as unknown as ConfigResponse;
}

function makePreferences(
  overrides: Partial<MePreferencesResponse> = {}
): MePreferencesResponse {
  return {
    selected_preset: "balanced",
    runbook_overrides: {},
    effective_runbook_values: { min_score_bps: 8, default_order_size_usd: 1000 },
    runbook_config_fields: ["min_score_bps", "default_order_size_usd"],
    runbook_presets: {
      balanced: { min_score_bps: 8, default_order_size_usd: 1000 },
    },
    tutorial: {
      welcome_hint_dismissed: false,
      welcome_completed: false,
      onboarding_completed: false,
    },
    hidden_deals: [],
    updated_at: null,
    ...overrides,
  } as MePreferencesResponse;
}

describe("runbookPreferences", () => {
  it("lists editable fields from effective_runbook_values", () => {
    expect(editableRunbookFields(makePreferences())).toEqual([
      "min_score_bps",
      "default_order_size_usd",
    ]);
  });

  it("builds PATCH /me/preferences from draft vs preset base", () => {
    const base = buildRunbookBaseValues(
      makeConfig(),
      ["min_score_bps", "default_order_size_usd"],
      presetValuesForSelection(makePreferences(), "balanced")
    );
    const draft = buildDraftFromRunbookValues(base, ["min_score_bps", "default_order_size_usd"]);
    draft.min_score_bps = "11";

    const { patch, invalidFields } = buildPreferencesPatchFromDraft(
      draft,
      ["min_score_bps", "default_order_size_usd"],
      base,
      "balanced"
    );
    expect(invalidFields).toEqual([]);
    expect(patch).toEqual({
      preset: "balanced",
      runbook_overrides: { min_score_bps: 11 },
    });
  });

  it("folds saved overrides into display values when requested", () => {
    const preferences = makePreferences({
      runbook_overrides: { min_score_bps: 12 },
      effective_runbook_values: { min_score_bps: 12, default_order_size_usd: 1000 },
    });
    const withOverrides = buildEffectiveDisplayValues(
      makeConfig(),
      preferences,
      ["min_score_bps", "default_order_size_usd"],
      "balanced",
      true
    );
    const purePreset = buildEffectiveDisplayValues(
      makeConfig(),
      preferences,
      ["min_score_bps", "default_order_size_usd"],
      "balanced",
      false
    );
    expect(withOverrides.min_score_bps).toBe(12);
    expect(purePreset.min_score_bps).toBe(8);
  });
});
