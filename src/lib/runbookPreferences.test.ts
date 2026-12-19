import type { ConfigResponse } from "../api/types";
import {
  buildDraftFromRunbookValues,
  buildProfileOverridePayload,
  buildRunbookBaseValues,
  isRunbookPreferenceValue,
  parseDraftPreferenceValue,
  resolveRuntimeKnobValues,
  RUNTIME_KNOB_FIELD_KEYS,
} from "./runbookPreferences";

function makeConfig(overrides: Partial<ConfigResponse> = {}): ConfigResponse {
  return {
    min_score_bps: 5,
    expected_hold_hours: 48,
    default_order_size_usd: 100,
    max_entry_slippage_bps: 20,
    max_reasonable_apr: 500,
    min_depth_quality: "B",
    runbook_config_fields: [...RUNTIME_KNOB_FIELD_KEYS],
    runbook_presets: {
      balanced: {
        min_score_bps: 8,
        expected_hold_hours: 48,
        default_order_size_usd: 100,
        max_entry_slippage_bps: 20,
        max_reasonable_apr: 500,
      },
    },
    ...overrides,
  } as ConfigResponse;
}

describe("runbookPreferences", () => {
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
    expect(parseDraftPreferenceValue(true)).toBe(true);
    expect(parseDraftPreferenceValue("")).toBeNull();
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
    expect(resolveRuntimeKnobValues(config).min_score_bps).toBe(5);
    expect(
      resolveRuntimeKnobValues(config, { min_score_bps: 11 }).min_score_bps
    ).toBe(11);
  });
});
