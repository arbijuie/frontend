import fixture from "../../e2e/fixtures/config.json";
import { FIELD_RANGES, draftErrors, rangeError } from "./settingsValidation";

describe("settingsValidation", () => {
  it("accepts the fixture config and every preset", () => {
    const config = fixture as unknown as Record<string, unknown>;
    const presets = config.runbook_presets as Record<string, Record<string, unknown>>;
    for (const values of [config, ...Object.values(presets)]) {
      for (const field of Object.keys(FIELD_RANGES)) {
        const value = values[field];
        if (typeof value === "number") {
          expect(rangeError(field, value), `${field}=${value}`).toBeNull();
        }
      }
    }
  });

  it("enforces the backend limits", () => {
    expect(rangeError("min_score_bps", 1000)).toBeNull();
    expect(rangeError("min_score_bps", 1001)).toBe("Enter at least 0 and at most 1000.");
    expect(rangeError("expected_hold_hours", 0)).toBe("Enter more than 0 and at most 720.");
    expect(rangeError("expected_hold_hours", 720)).toBeNull();
    expect(rangeError("portfolio_usd", -1)).toBe("Enter at least 0.");
    expect(rangeError("max_correlated_positions", 1.5)).toBe("Enter a whole number.");
    expect(rangeError("max_entry_adl_level", 6)).not.toBeNull();
  });

  it("reports fraction limits as percentages", () => {
    expect(rangeError("max_position_pct", 1.2)).toBe("Enter at least 0 and at most 100.");
    expect(rangeError("correlation_threshold", 0)).toBe("Enter more than 0 and at most 100.");
    expect(rangeError("hold_window_instability_scale", 1)).toBe(
      "Enter at least 0 and less than 100."
    );
  });

  it("leaves fields without a backend limit unchecked", () => {
    expect(rangeError("min_volume_24h", -5)).toBeNull();
    expect(rangeError("stale_data_s", -1)).toBeNull();
  });

  it("keeps the price gap exit at or below the entry", () => {
    const draft = { basis_entry_bps: "10", basis_exit_bps: "12" };
    const fields = Object.keys(draft);
    expect(Object.keys(draftErrors(draft, fields))).toEqual(["basis_exit_bps"]);
    expect(Object.keys(draftErrors(draft, fields, { exitHidden: true }))).toEqual([
      "basis_entry_bps",
    ]);
  });
});
