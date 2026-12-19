import { describe, expect, it } from "vitest";
import type { ConfigResponse } from "../api/types";
import type { MePreferencesResponse } from "../api/me-preferences";
import {
  DEALS_LAYER1_FIELDS,
  isDealsLayer1Field,
  withoutDealsLayer1Fields,
  buildDraftFromRunbookValues,
  buildEffectiveDisplayValues,
  buildPreferencesPatchFromDraft,
  buildProfileOverridePayload,
  buildRunbookBaseValues,
  editableRunbookFields,
  isRunbookPreferenceValue,
  parseDraftPreferenceValue,
  presetValuesForSelection,
  resolveRuntimeKnobValues,
  RUNTIME_KNOB_FIELD_KEYS,
} from "./runbookPreferences";

function makeConfig(overrides: Partial<ConfigResponse> = {}): ConfigResponse {
  return {
    min_score_bps: 5,
    expected_hold_hours: 48,
    default_order_size_usd: 1000,
    max_entry_slippage_bps: 20,
    max_reasonable_apr: 500,
    min_depth_quality: "B",
    runbook_config_fields: ["min_score_bps", "default_order_size_usd", "expected_hold_hours"],
    runbook_presets: {
      balanced: { min_score_bps: 8, default_order_size_usd: 1000, expected_hold_hours: 48 },
    },
    ...overrides,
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

  it("accepts only number and boolean preference values", () => {
    expect(isRunbookPreferenceValue(9)).toBe(true);
    expect(isRunbookPreferenceValue(true)).toBe(true);
    expect(isRunbookPreferenceValue("B")).toBe(false);
    expect(isRunbookPreferenceValue(null)).toBe(false);
  });

  it("builds draft strings from runbook values", () => {
    const draft = buildDraftFromRunbookValues(
      { min_score_bps: 9, require_isolated_margin: true },
      ["min_score_bps", "require_isolated_margin"]
    );
    expect(draft).toEqual({ min_score_bps: "9", require_isolated_margin: true });
  });

  it("parses draft preference values and rejects empty/invalid numbers", () => {
    expect(parseDraftPreferenceValue("12.5")).toBe(12.5);
    expect(parseDraftPreferenceValue("0")).toBe(0);
    expect(parseDraftPreferenceValue(true)).toBe(true);
    expect(parseDraftPreferenceValue("")).toBeNull();
    expect(parseDraftPreferenceValue("   ")).toBeNull();
    expect(parseDraftPreferenceValue("nope")).toBeNull();
  });

  it("prefers preset values over live config for the base", () => {
    const config = makeConfig();
    const base = buildRunbookBaseValues(config, ["min_score_bps", "expected_hold_hours"], {
      min_score_bps: 12,
    });
    expect(base.min_score_bps).toBe(12);
    expect(base.expected_hold_hours).toBe(48);
  });

  it("stores only diffs from the preset/runtime base as overrides", () => {
    const { overrides, invalidFields } = buildProfileOverridePayload(
      { min_score_bps: "9", expected_hold_hours: "48", max_reasonable_apr: "" },
      ["min_score_bps", "expected_hold_hours", "max_reasonable_apr"],
      { min_score_bps: 8, expected_hold_hours: 48, max_reasonable_apr: 500 }
    );
    expect(invalidFields).toEqual(["max_reasonable_apr"]);
    expect(overrides).toEqual({ min_score_bps: 9 });
  });

  it("resolves knob values from effective preferences first, then config", () => {
    const config = makeConfig({ min_score_bps: 5 });
    expect(RUNTIME_KNOB_FIELD_KEYS).toContain("min_score_bps");
    expect(resolveRuntimeKnobValues(config).min_score_bps).toBe(5);
    expect(resolveRuntimeKnobValues(config, { min_score_bps: 11 }).min_score_bps).toBe(11);
  });

  it("owns the five Deals knobs and drops them from Style field lists", () => {
    expect([...DEALS_LAYER1_FIELDS]).toEqual([
      "min_score_bps",
      "expected_hold_hours",
      "default_order_size_usd",
      "max_entry_slippage_bps",
      "max_reasonable_apr",
    ]);
    expect(isDealsLayer1Field("min_score_bps")).toBe(true);
    expect(isDealsLayer1Field("min_volume_24h")).toBe(false);
    expect(
      withoutDealsLayer1Fields([
        "min_score_bps",
        "min_volume_24h",
        "default_order_size_usd",
        "portfolio_usd",
      ])
    ).toEqual(["min_volume_24h", "portfolio_usd"]);
  });
});
