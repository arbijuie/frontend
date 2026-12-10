import { describe, expect, it } from "vitest";
import openapiSchema from "../api/generated/openapi.schema.json";
import {
  BASIC_FIELDS,
  FIELD_HELP,
  FIELD_LABELS,
  fieldHelp,
  fieldLabel,
  formatSettingValue,
  splitBasicAndExpertFields,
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

  it("splits editable fields into Basic and For experts without dropping any field", () => {
    const { basicFields, expertGroups } = splitBasicAndExpertFields(RUNBOOK_FIELDS);
    expect(basicFields).toEqual(BASIC_FIELDS);
    const expertFields = expertGroups.flatMap((group) => group.fields);
    const combined = new Set([...basicFields, ...expertFields]);
    expect(combined.size).toBe(RUNBOOK_FIELDS.length);
    for (const field of RUNBOOK_FIELDS) {
      expect(combined.has(field)).toBe(true);
    }
  });

  it("formats boolean setting values as On/Off", () => {
    expect(formatSettingValue(true)).toBe("On");
    expect(formatSettingValue(false)).toBe("Off");
    expect(formatSettingValue(42)).toBe("42");
  });
});
