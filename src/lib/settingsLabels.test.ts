import { describe, expect, it } from "vitest";
import openapiSchema from "../api/generated/openapi.schema.json";
import {
  FIELD_HELP,
  FIELD_LABELS,
  FIELD_UNITS,
  FIELD_ZERO_NOTES,
  SPLIT_PERSONAL_FIELDS,
  fieldHelp,
  fieldLabel,
  formatSettingValue,
  fromDisplayValue,
  toDisplayValue,
  isPersonalFeedIgnoredField,
} from "./settingsLabels";

// Derive canonical editable runbook fields straight from the generated OpenAPI schema so any
// newly added backend runbook field immediately fails this test until labeled in plain English.
const RUNBOOK_FIELDS: string[] =
  (
    openapiSchema.components.schemas.UserPreferencesResponse.properties.runbook_config_fields as {
      default?: string[];
    }
  ).default ?? [];

describe("settingsLabels", () => {
  it("provides a plain-English label and one-line help for every editable runbook field", () => {
    expect(RUNBOOK_FIELDS.length).toBeGreaterThan(20);
    for (const field of RUNBOOK_FIELDS) {
      const label = FIELD_LABELS[field];
      const help = FIELD_HELP[field];
      expect(label, `missing plain label for ${field}`).toBeTruthy();
      expect(label).not.toBe(field);
      expect(help, `missing one-line help for ${field}`).toBeTruthy();
      expect(fieldLabel(field)).toBe(label);
      expect(fieldHelp(field)).toBe(help);
    }
  });

  it("groups every editable runbook field exactly once", () => {
    expect([...SPLIT_PERSONAL_FIELDS].sort()).toEqual([...RUNBOOK_FIELDS].sort());
  });

  it("keeps units out of labels and only defines units and notes for runbook fields", () => {
    for (const field of RUNBOOK_FIELDS) {
      expect(FIELD_LABELS[field], field).not.toMatch(/\(.*\)/);
    }
    for (const field of [...Object.keys(FIELD_UNITS), ...Object.keys(FIELD_ZERO_NOTES)]) {
      expect(RUNBOOK_FIELDS).toContain(field);
    }
  });

  it("flags the four fields the personal Deals feed ignores", () => {
    expect(RUNBOOK_FIELDS.filter(isPersonalFeedIgnoredField).sort()).toEqual([
      "anti_churn_cooldown_s",
      "anti_churn_score_multiplier",
      "basis_exit_bps",
      "basis_max_hold_multiplier",
    ]);
  });

  it("appends the field unit when formatting a value", () => {
    expect(formatSettingValue(9, "min_score_bps")).toBe("9 bps");
    expect(formatSettingValue(500, "portfolio_usd")).toBe("$500");
    expect(formatSettingValue(0.2, "max_position_pct")).toBe("20 %");
  });

  it("converts fractions to and from percentages without float noise", () => {
    expect(toDisplayValue("max_position_pct", "0.07")).toBe("7");
    expect(fromDisplayValue("max_position_pct", "7")).toBe("0.07");
    expect(toDisplayValue("max_volume_fraction", "0.0000001")).toBe("0.00001");
    expect(fromDisplayValue("correlation_threshold", "57.5")).toBe("0.575");
    expect(fromDisplayValue("hold_window_instability_scale", "")).toBe("");
    expect(toDisplayValue("min_score_bps", "0.5")).toBe("0.5");
  });

  it("formats boolean setting values as On/Off", () => {
    expect(formatSettingValue(true)).toBe("On");
    expect(formatSettingValue(false)).toBe("Off");
    expect(formatSettingValue(42)).toBe("42");
  });
});
