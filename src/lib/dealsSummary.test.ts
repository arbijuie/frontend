import { describe, expect, it } from "vitest";
import type { OpportunityItem } from "../api/types";
import { dealsSummary, emptyDealsCopy, excludeDangerPrices, isDangerPrice } from "./dealsSummary";

const item = (status: OpportunityItem["status"], code?: string) =>
  ({
    status,
    reasons: code ? [{ code, message: "score 4.00bps < min", severity: "watching" }] : [],
  }) as OpportunityItem;

function priced(longMid: string, shortMid: string): OpportunityItem {
  return {
    strategy_type: "funding_arbitrage",
    basis_bps: 8,
    legs: [
      { side: "long", venue: "lighter" },
      { side: "short", venue: "extended" },
    ],
    microstructure_by_exchange: {
      lighter: { mid: longMid },
      extended: { mid: shortMid },
    },
  } as unknown as OpportunityItem;
}

describe("dealsSummary", () => {
  it("says plainly when no deal is ready", () => {
    expect(dealsSummary([item("watching"), item("blocked"), item("blocked")])).toBe(
      "No deals are ready to open right now. 1 on watch, 2 blocked."
    );
  });

  it("counts ready deals", () => {
    expect(dealsSummary([item("ready"), item("ready"), item("blocked")])).toBe(
      "2 deals are ready to open. 0 on watch, 1 blocked."
    );
  });

  it("names a gap over 20% as danger, including a 3x price, and keeps the payload otherwise", () => {
    const danger = priced("1.98", "0.087");
    const triple = priced("3", "1");
    const calm = priced("100", "101");
    const bundled = priced("1000", "1");

    expect(isDangerPrice(danger)).toBe(true);
    expect(isDangerPrice(triple)).toBe(true);
    expect(isDangerPrice(calm)).toBe(false);
    expect(isDangerPrice(bundled)).toBe(false);
    expect(excludeDangerPrices([danger, calm, bundled])).toEqual([calm, bundled]);
  });

  it("gives the empty list a watch count and one plain reason", () => {
    expect(
      emptyDealsCopy([
        item("watching", "real_fee_unavailable"),
        item("watching", "real_fee_unavailable"),
        item("blocked", "score_below_min"),
      ])
    ).toEqual({
      title: "No deals ready yet",
      description: "2 on watch. Real fee data is missing for this exchange.",
    });
    expect(emptyDealsCopy([]).description).toBe("0 on watch. Nothing is ready to open yet.");
    expect(emptyDealsCopy([]).description).not.toMatch(/configured thresholds/i);
  });
});
