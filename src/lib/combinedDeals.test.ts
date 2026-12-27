import { describe, expect, it } from "vitest";
import type { OpportunityItem } from "../api/types";
import {
  blockedCombinedDeals,
  combineDeals,
  dangerPriceCombinedDeals,
  missingFeeWarning,
  payoffTrustworthy,
  pickDealForPage,
  traderCombinedDeals,
} from "./combinedDeals";

function deal(overrides: Partial<OpportunityItem> & { long?: string; short?: string } = {}): OpportunityItem {
  const long = overrides.long ?? "hyperliquid";
  const short = overrides.short ?? "extended";
  return {
    symbol: "ETH",
    strategy_type: "funding_arbitrage",
    strategy_profile_id: "baseline-v1",
    status: "watching",
    legs: [
      { venue: long, side: "long", instrument_kind: "perp" },
      { venue: short, side: "short", instrument_kind: "perp" },
    ],
    long_rate_apr: 1,
    short_rate_apr: 2,
    funding_diff_apr: 10,
    funding_edge_bps: 10,
    basis_bps: 1,
    total_cost_bps: 4,
    signal_score_bps: 6,
    execution_adjusted_score_bps: 6,
    combined_score: 6,
    reasons: [],
    ...overrides,
  } as OpportunityItem;
}

describe("combineDeals", () => {
  it("shows one card per coin and venues and names strategies inside", () => {
    const combined = combineDeals([
      deal({ strategy_type: "funding_arbitrage", funding_diff_apr: 12, status: "watching" }),
      deal({ strategy_type: "cash_and_carry", funding_diff_apr: 18, status: "ready" }),
    ]);
    expect(combined).toHaveLength(1);
    expect(combined[0]?.status).toBe("ready");
    expect(combined[0]?.item.funding_diff_apr).toBe(18);
    expect(combined[0]?.strategies).toEqual(["Funding arbitrage", "Cash and carry"]);
  });

  it("uses the best Watching income when no strategy is Ready", () => {
    const combined = combineDeals([
      deal({ strategy_type: "funding_arbitrage", funding_diff_apr: 9, status: "watching" }),
      deal({ strategy_type: "basis_convergence", funding_diff_apr: 14, status: "watching" }),
    ]);
    expect(combined[0]?.status).toBe("watching");
    expect(combined[0]?.item.funding_diff_apr).toBe(14);
  });

  it("hides all-Blocked pairs from the trader list", () => {
    const combined = combineDeals([
      deal({ symbol: "AAA", status: "blocked", funding_diff_apr: 4 }),
      deal({ symbol: "BBB", status: "watching", funding_diff_apr: 8 }),
    ]);
    expect(traderCombinedDeals(combined).map((item) => item.symbol)).toEqual(["BBB"]);
    expect(blockedCombinedDeals(combined).map((item) => item.symbol)).toEqual(["AAA"]);
  });

  it("keeps a Ready wrong-token pair out of the Blocked bucket", () => {
    const combined = combineDeals([
      deal({
        symbol: "PRL",
        status: "ready",
        long: "lighter",
        short: "extended",
        microstructure_by_exchange: {
          lighter: { mid: "1.98", depth_source: "real_rest", fee_source: "real_rest", price_source: "real_rest" },
          extended: {
            mid: "0.087",
            depth_source: "real_rest",
            fee_source: "real_rest",
            price_source: "real_rest",
          },
        },
      }),
      deal({ symbol: "AAA", status: "blocked", funding_diff_apr: 4 }),
    ]);
    expect(traderCombinedDeals(combined).map((item) => item.symbol)).toEqual([]);
    expect(blockedCombinedDeals(combined).map((item) => item.symbol)).toEqual(["AAA"]);
    expect(dangerPriceCombinedDeals(combined).map((item) => item.symbol)).toEqual(["PRL"]);
    expect(dangerPriceCombinedDeals(combined)[0]?.status).toBe("ready");
  });

  it("picks the combined representative for the deal page", () => {
    const picked = pickDealForPage(
      [
        deal({ strategy_type: "funding_arbitrage", status: "watching", funding_diff_apr: 7 }),
        deal({ strategy_type: "cash_and_carry", status: "ready", funding_diff_apr: 11 }),
      ],
      "ETH",
      "hyperliquid",
      "extended"
    );
    expect(picked?.status).toBe("ready");
    expect(picked?.item.strategy_type).toBe("cash_and_carry");
  });

  it("treats a favourable entry gap as trustworthy when cost payoff is known", () => {
    expect(
      payoffTrustworthy(
        deal({
          hours_to_breakeven: null,
          min_profitable_hours: 96,
          effective_hold_hours: 720,
          funding_diff_apr: 18.25,
          total_cost_bps: 20,
        })
      )
    ).toBe(true);
  });

  it("does not treat a missing cost payoff as trustworthy", () => {
    expect(
      payoffTrustworthy(
        deal({
          hours_to_breakeven: 96,
          min_profitable_hours: null,
          effective_hold_hours: 720,
        })
      )
    ).toBe(false);
  });

  it("names the Aster wallet-deposit wait on missing fees", () => {
    expect(
      missingFeeWarning(
        deal({
          long: "aster",
          short: "bybit",
          reasons: [{ code: "real_fee_unavailable", message: "missing", severity: "watching" }],
        })
      )
    ).toMatch(/wallet deposit is still waiting/);
  });
});
