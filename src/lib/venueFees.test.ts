import { describe, expect, it } from "vitest";
import {
  feeSourceText,
  liveTakerFeeText,
  missingFeeCauseText,
  type VenueFeeItem,
} from "./venueFees";

function item(overrides: Partial<VenueFeeItem> = {}): VenueFeeItem {
  return {
    source_state: "unavailable",
    coverage: "none",
    live_taker_fee_per_side: null,
    live_taker_fee_min: null,
    live_taker_fee_max: null,
    config_fallback_taker_fee_per_side: 0.035,
    live_symbol_count: 0,
    missing_real_fee: 0,
    missing_real_fee_causes: {},
    missing_symbols: [],
    failure_detail: null,
    ...overrides,
  };
}

describe("venueFees", () => {
  it("shows a uniform live taker fee only for real_rest", () => {
    expect(
      liveTakerFeeText(
        item({
          source_state: "real_rest",
          coverage: "complete",
          live_taker_fee_per_side: 0.041,
        })
      )
    ).toBe("0.041 %");
    expect(liveTakerFeeText(item({ source_state: "config", live_taker_fee_per_side: 0.035 }))).toBe(
      "No live fee this pass"
    );
  });

  it("shows a live fee range when symbols differ", () => {
    expect(
      liveTakerFeeText(
        item({
          source_state: "real_rest",
          coverage: "complete",
          live_taker_fee_min: 0,
          live_taker_fee_max: 0.02,
        })
      )
    ).toBe("0 % – 0.02 %");
  });

  it("labels config fallback and missing-fee causes", () => {
    expect(feeSourceText(item({ source_state: "config" }))).toBe("config fallback");
    expect(feeSourceText(item({ source_state: "real_rest", coverage: "partial" }))).toBe(
      "real_rest (partial coverage)"
    );
    expect(
      missingFeeCauseText(
        item({ missing_real_fee_causes: { user_fees_fetch_failed: 242, symbol_fee_missing: 3 } })
      )
    ).toBe("user_fees_fetch_failed (242), symbol_fee_missing (3)");
  });
});
