import { describe, expect, it } from "vitest";
import {
  SETTINGS_MEANING_GROUPS,
  SPLIT_PERSONAL_FIELDS,
  PRODUCT_MODES,
  meaningGroupsForFields,
  meaningGroupsForStyleFields,
  ungroupedEditableFields,
  ungroupedStyleFields,
} from "./settingsModel";

describe("settingsModel", () => {
  it("keeps meaning-group fields a partition of the personal runbook set", () => {
    const fromGroups = SETTINGS_MEANING_GROUPS.flatMap((group) => group.fields);
    expect([...fromGroups].sort()).toEqual([...SPLIT_PERSONAL_FIELDS].sort());
    expect(new Set(fromGroups).size).toBe(fromGroups.length);
  });

  it("uses the five shared settings groups in order", () => {
    expect(SETTINGS_MEANING_GROUPS.map((group) => group.title)).toEqual([
      "Deal readiness",
      "Sizing & capital",
      "Risk & safety",
      "Price gap",
      "Cash & carry",
    ]);
  });

  it("exposes the four product presets in strictness order", () => {
    expect(PRODUCT_MODES.map((mode) => mode.preset)).toEqual([
      "conservative",
      "balanced",
      "aggressive",
      "exploratory",
    ]);
  });

  it("filters meaning groups to editable fields and reports leftovers", () => {
    const editable = ["min_score_bps", "default_order_size_usd", "some_future_field"];
    const groups = meaningGroupsForFields(editable);
    expect(groups.map((group) => group.id)).toEqual(["deal-readiness", "sizing-capital"]);
    expect(groups[0]?.fields).toEqual(["min_score_bps"]);
    expect(ungroupedEditableFields(editable)).toEqual(["some_future_field"]);
  });

  it("hides Deals layer-1 knobs from Style meaning groups", () => {
    const editable = [
      "min_score_bps",
      "min_volume_24h",
      "default_order_size_usd",
      "some_future_field",
    ];
    const groups = meaningGroupsForStyleFields(editable);
    expect(groups.map((group) => group.id)).toEqual(["deal-readiness"]);
    expect(groups[0]?.fields).toEqual(["min_volume_24h"]);
    expect(ungroupedStyleFields(editable)).toEqual(["some_future_field"]);
  });

  it("hides the fields the personal feed ignores from Style only", () => {
    const editable = ["max_entry_adl_level", "anti_churn_cooldown_s", "basis_exit_bps"];
    expect(meaningGroupsForStyleFields(editable).flatMap((group) => group.fields)).toEqual([
      "max_entry_adl_level",
    ]);
    expect(meaningGroupsForFields(editable).flatMap((group) => group.fields)).toEqual(editable);
  });
});
