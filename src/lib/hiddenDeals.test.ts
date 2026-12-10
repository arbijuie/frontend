import { describe, expect, it } from "vitest";
import type { OpportunityItem } from "../api/types";
import {
  addHiddenDeal,
  dealKey,
  filterHiddenDeals,
  isDealHidden,
  parseDealKey,
  removeHiddenDeal,
} from "./hiddenDeals";

function item(symbol: string, long: string, short: string): OpportunityItem {
  return {
    symbol,
    legs: [
      { side: "long", venue: long },
      { side: "short", venue: short },
    ],
  } as unknown as OpportunityItem;
}

describe("hiddenDeals", () => {
  it("normalizes and parses canonical deal keys", () => {
    expect(dealKey(" btc ", "HyperLiquid", "Lighter")).toBe("BTC:hyperliquid:lighter");
    expect(parseDealKey("PRL:lighter:binance")).toEqual({
      symbol: "PRL",
      long: "lighter",
      short: "binance",
    });
    expect(parseDealKey("invalid")).toBeNull();
  });

  it("adds, checks, filters, and removes hidden deals without duplicates", () => {
    const initial = addHiddenDeal([], "btc:HyperLiquid:Lighter");
    expect(initial).toEqual(["BTC:hyperliquid:lighter"]);
    expect(addHiddenDeal(initial, "BTC:hyperliquid:lighter")).toEqual(["BTC:hyperliquid:lighter"]);
    expect(isDealHidden(initial, "btc:hyperliquid:lighter")).toBe(true);

    const filtered = filterHiddenDeals(
      [item("BTC", "hyperliquid", "lighter"), item("ETH", "hyperliquid", "lighter")],
      initial
    );
    expect(filtered.map((entry) => entry.symbol)).toEqual(["ETH"]);

    expect(removeHiddenDeal(initial, "BTC:hyperliquid:lighter")).toEqual([]);
  });
});
