import { fireEvent, render, screen } from "@testing-library/react";

import OpportunityCard from "./OpportunityCard";
import { type OpportunityItem, TEST_TAKER_FEE_BY_EXCHANGE } from "../../api/types";

function makeItem(): OpportunityItem {
  return {
    symbol: "BTC",
    strategy_type: "funding_arbitrage",
    strategy_profile_id: "baseline-v1",
    legs: [
      {
        instrument_kind: "perp",
        venue: "hyperliquid",
        venue_native_symbol: "BTC",
        normalized_symbol: "BTC",
        side: "long",
        mark_price: "100",
        index_price: "100",
        funding_rate: 5,
        borrow_rate: null,
        fee_taker: 0.035,
        fee_maker: null,
        margin_mode: null,
        settlement_ccy: "USDC",
        quote_asset: "USDC",
      },
      {
        instrument_kind: "perp",
        venue: "lighter",
        venue_native_symbol: "BTC",
        normalized_symbol: "BTC",
        side: "short",
        mark_price: "101",
        index_price: "101",
        funding_rate: 20,
        borrow_rate: null,
        fee_taker: 0.001,
        fee_maker: null,
        margin_mode: null,
        settlement_ccy: "USDC",
        quote_asset: "USDC",
      },
    ],
    persistence_hours: 2,
    long_rate_apr: 5,
    short_rate_apr: 20,
    funding_diff_apr: 15,
    funding_edge_bps: 12,
    basis_bps: 8,
    basis_bonus_bps: 4,
    fee_impact_bps: 2,
    slippage_impact_bps: 1,
    source_penalty_bps: 0,
    total_cost_bps: 3,
    depth_source_state_by_exchange: {
      hyperliquid: "real_rest",
      lighter: "real_rest",
    },
    fee_source_state_by_exchange: {
      hyperliquid: "real_rest",
      lighter: "real_rest",
    },
    effective_taker_fee_by_exchange: TEST_TAKER_FEE_BY_EXCHANGE,
    long_hours_to_next_funding: 0.5,
    short_hours_to_next_funding: 0.2,
    funding_timing_asymmetry_hours: 0.3,
    funding_timing_penalty_bps: 0.0,
    basis_expansion_penalty_bps: 0,
    negative_funding_penalty_bps: 0,
    min_profitable_hours: 10,
    hours_to_breakeven: null,
    effective_hold_hours: 72,
    signal_score_bps: 16,
    execution_adjusted_score_bps: 13,
    combined_score: 13,
    long_forecast: null,
    short_forecast: null,
    funding_instability_multiplier: 1,
    basis_trend: null,
    basis_divergence_hours: null,
    liquidity_tier: "M",
    recommended_size_usd: 1000,
    depth_quality: "B",
    status: "watching",
    reasons: [
      {
        code: "score_below_min",
        message: "score 4.00bps < min score 5.00bps",
        severity: "watching",
      },
      {
        code: "funding_flips",
        message: "funding direction flipped 1x in last 0.1h",
        severity: "watching",
      },
    ],
  };
}

function metricValue(label: string) {
  return screen.getByText(label).nextElementSibling?.textContent;
}

describe("OpportunityCard", () => {
  it("renders reasons in plain English", () => {
    render(
      <OpportunityCard item={makeItem()} updatedAt={"2026-01-01T00:00:00Z"} now={new Date()} />
    );

    fireEvent.click(screen.getByRole("button", { name: /more details/i }));

    expect(screen.getByText(/Income too small to enter/)).toBeTruthy();
    expect(screen.getByText(/Payout rate changed direction today/)).toBeTruthy();
  });

  it("includes basis divergence penalty in score breakdown", () => {
    const item = makeItem();
    item.basis_expansion_penalty_bps = 1;
    item.combined_score = 12;

    render(<OpportunityCard item={item} updatedAt={"2026-01-01T00:00:00Z"} now={new Date()} />);

    fireEvent.click(screen.getByRole("button", { name: /more details/i }));

    expect(screen.getByText(/basis divergence penalty/i)).toBeTruthy();
    expect(screen.getByText(/-1\.00/)).toBeTruthy();
  });

  it("shows historical win rate with closed trade count when available", () => {
    const item = makeItem();
    item.historical_win_rate = 0.5;
    item.historical_closed_trades = 20;

    render(<OpportunityCard item={item} updatedAt={"2026-01-01T00:00:00Z"} now={new Date()} />);

    fireEvent.click(screen.getByRole("button", { name: /more details/i }));

    expect(screen.getByText(/historical win rate/i)).toBeTruthy();
    expect(screen.getByText("50% (20 trades)")).toBeTruthy();
  });

  it("shows a placeholder when no historical win rate is known", () => {
    render(
      <OpportunityCard item={makeItem()} updatedAt={"2026-01-01T00:00:00Z"} now={new Date()} />
    );

    fireEvent.click(screen.getByRole("button", { name: /more details/i }));

    const label = screen.getByText(/historical win rate/i);
    expect(label.nextElementSibling?.textContent).toBe("—");
  });

  it("shows source penalty and canonical source states in provenance", () => {
    const item = makeItem();
    item.source_penalty_bps = 3;
    item.depth_source_state_by_exchange = {
      hyperliquid: "real_rest",
      lighter: "unavailable",
    };
    item.fee_source_state_by_exchange = {
      hyperliquid: "real_rest",
      lighter: "config",
    };

    render(<OpportunityCard item={item} updatedAt={"2026-01-01T00:00:00Z"} now={new Date()} />);

    fireEvent.click(screen.getByRole("button", { name: /more details/i }));
    expect(screen.getByText("Total cost (fees + slippage + source penalty)")).toBeTruthy();
    expect(screen.getByText(/^source penalty$/i)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /show data provenance/i }));

    expect(screen.getByText("real_rest / unavailable")).toBeTruthy();
    expect(screen.getByText("real_rest / config")).toBeTruthy();
  });

  it("shows canonical microstructure values for both legs in provenance", () => {
    const item = makeItem();
    item.microstructure_by_exchange = {
      hyperliquid: {
        best_ask: "100.20",
        best_bid: "100.00",
        mid: "100.10",
        spread_bps: 2.0,
        depth_band_5bps_usd: 60000,
        depth_band_10bps_usd: 120000,
        depth_band_20bps_usd: 240000,
        imbalance: 0.1,
        quality: "A",
        price_source: "real_rest",
        depth_source: "real_rest",
        fee_source: "real_rest",
      },
      lighter: {
        best_ask: "101.40",
        best_bid: "101.00",
        mid: "101.20",
        spread_bps: 3.95,
        depth_band_5bps_usd: 45000,
        depth_band_10bps_usd: 90000,
        depth_band_20bps_usd: 180000,
        imbalance: -0.05,
        quality: "B",
        price_source: "real_ws",
        depth_source: "real_ws",
        fee_source: "config",
      },
    };

    render(<OpportunityCard item={item} updatedAt={"2026-01-01T00:00:00Z"} now={new Date()} />);

    fireEvent.click(screen.getByRole("button", { name: /more details/i }));
    fireEvent.click(screen.getByRole("button", { name: /show data provenance/i }));

    expect(screen.getByText("2.00 / 3.95")).toBeTruthy();
    expect(screen.getByText("120000 / 90000")).toBeTruthy();
    expect(screen.getByText("240000 / 180000")).toBeTruthy();
    expect(screen.getByText("100.10 / 101.20")).toBeTruthy();
    expect(screen.getAllByText("real_rest / real_ws").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("real_rest / config")).toBeTruthy();
  });

  it("renders unavailable depth bands as placeholders in provenance", () => {
    const item = makeItem();
    item.microstructure_by_exchange = {
      hyperliquid: {
        best_ask: null,
        best_bid: null,
        mid: null,
        spread_bps: null,
        depth_band_5bps_usd: null,
        depth_band_10bps_usd: null,
        depth_band_20bps_usd: null,
        imbalance: null,
        quality: null,
        price_source: "unavailable",
        depth_source: "unavailable",
        fee_source: "config",
      },
      lighter: {
        best_ask: null,
        best_bid: null,
        mid: null,
        spread_bps: null,
        depth_band_5bps_usd: null,
        depth_band_10bps_usd: null,
        depth_band_20bps_usd: null,
        imbalance: null,
        quality: null,
        price_source: "unavailable",
        depth_source: "unavailable",
        fee_source: "config",
      },
    };

    render(<OpportunityCard item={item} updatedAt={"2026-01-01T00:00:00Z"} now={new Date()} />);

    fireEvent.click(screen.getByRole("button", { name: /more details/i }));
    fireEvent.click(screen.getByRole("button", { name: /show data provenance/i }));

    expect(screen.getAllByText("— / —").length).toBeGreaterThan(0);
  });

  it("lists correlated symbols when the cluster cap recorded them", () => {
    const item = makeItem();
    item.correlated_with = ["MEME1", "MEME2", "MEME3"];

    render(<OpportunityCard item={item} updatedAt={"2026-01-01T00:00:00Z"} now={new Date()} />);

    fireEvent.click(screen.getByRole("button", { name: /more details/i }));

    expect(screen.getByText(/correlated with/i)).toBeTruthy();
    expect(screen.getByText("MEME1, MEME2, MEME3")).toBeTruthy();
  });

  it("omits the correlated row when there are no correlated symbols", () => {
    render(
      <OpportunityCard item={makeItem()} updatedAt={"2026-01-01T00:00:00Z"} now={new Date()} />
    );

    fireEvent.click(screen.getByRole("button", { name: /more details/i }));

    expect(screen.queryByText(/correlated with/i)).toBeNull();
  });

  it("shows fallback placeholders when risk lens fields are null", () => {
    const item = makeItem();
    item.liquidity_tier = null;
    item.funding_timing_asymmetry_hours = null;
    item.basis_divergence_hours = null;
    item.effective_hold_hours = null;
    item.min_profitable_hours = null;

    render(<OpportunityCard item={item} updatedAt={"2026-01-01T00:00:00Z"} now={new Date()} />);

    fireEvent.click(screen.getByRole("button", { name: /more details/i }));

    expect(screen.getByText("unknown")).toBeTruthy();
    expect(screen.getByText("n/a (different funding intervals)")).toBeTruthy();
    expect(screen.getByText("not profitable on funding")).toBeTruthy();
    expect(screen.getAllByText("not enough data")).toHaveLength(2);
  });

  it("says Unknown for costs and payoff when fees are missing", () => {
    const item = makeItem();
    item.reasons = [{ code: "real_fee_unavailable", message: "fee missing", severity: "watching" }];

    render(<OpportunityCard item={item} updatedAt={"2026-01-01T00:00:00Z"} now={new Date()} />);
    fireEvent.click(screen.getByRole("button", { name: /more details/i }));

    expect(metricValue("Costs to enter and exit")).toBe("Unknown");
    expect(metricValue("Pays off in")).toBe("Unknown");
  });

  it("shows costs and payoff when fees are known", () => {
    const item = makeItem();
    item.total_cost_bps = 12;
    item.min_profitable_hours = 96;

    render(<OpportunityCard item={item} updatedAt={"2026-01-01T00:00:00Z"} now={new Date()} />);
    fireEvent.click(screen.getByRole("button", { name: /more details/i }));

    expect(metricValue("Costs to enter and exit")).toBe("0.12%");
    expect(metricValue("Pays off in")).toBe("4 days");
  });

  it("keeps known costs when only the payoff is unknown", () => {
    const item = makeItem();
    item.total_cost_bps = 12;
    item.min_profitable_hours = null;

    render(<OpportunityCard item={item} updatedAt={"2026-01-01T00:00:00Z"} now={new Date()} />);
    fireEvent.click(screen.getByRole("button", { name: /more details/i }));

    expect(metricValue("Costs to enter and exit")).toBe("0.12%");
    expect(metricValue("Pays off in")).toBe("Unknown");
  });

  it("renders risk lens values when present", () => {
    const item = makeItem();
    item.liquidity_tier = "H";
    item.funding_timing_asymmetry_hours = 2.5;
    item.basis_divergence_hours = 1.2;
    item.effective_hold_hours = 48;
    item.min_profitable_hours = 6;

    render(<OpportunityCard item={item} updatedAt={"2026-01-01T00:00:00Z"} now={new Date()} />);

    fireEvent.click(screen.getByRole("button", { name: /more details/i }));

    expect(screen.getByText("High")).toBeTruthy();
    expect(screen.getByText("2.5h")).toBeTruthy();
    expect(screen.getByText("1.2h")).toBeTruthy();
    expect(screen.getByText("48.0h")).toBeTruthy();
    expect(screen.getByText("6.0h")).toBeTruthy();
    expect(screen.getByText("6 h")).toBeTruthy();
  });

  it("shows provenance section with effective taker fees after expanding it", () => {
    const item = makeItem();
    item.effective_taker_fee_by_exchange = { hyperliquid: 0.00035, lighter: 0.0001 };

    render(<OpportunityCard item={item} updatedAt={"2026-01-01T00:00:00Z"} now={new Date()} />);

    fireEvent.click(screen.getByRole("button", { name: /more details/i }));
    expect(screen.queryByText("Provenance")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /show data provenance/i }));

    expect(screen.getByText("Provenance")).toBeTruthy();
    expect(screen.getByText("0.035% / 0.010%")).toBeTruthy();
  });

  it("shows the Risk Lens section header right after More details", () => {
    render(
      <OpportunityCard item={makeItem()} updatedAt={"2026-01-01T00:00:00Z"} now={new Date()} />
    );

    fireEvent.click(screen.getByRole("button", { name: /more details/i }));

    expect(screen.getByText("Risk Lens")).toBeTruthy();
  });

  it("toggles the provenance button label between show and hide", () => {
    render(
      <OpportunityCard item={makeItem()} updatedAt={"2026-01-01T00:00:00Z"} now={new Date()} />
    );

    fireEvent.click(screen.getByRole("button", { name: /more details/i }));
    expect(screen.getByRole("button", { name: /show data provenance/i })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /show data provenance/i }));
    expect(screen.getByRole("button", { name: /hide data provenance/i })).toBeTruthy();
  });

  it("exposes expand state and a per-card accessible name on the details button", () => {
    render(
      <OpportunityCard item={makeItem()} updatedAt={"2026-01-01T00:00:00Z"} now={new Date()} />
    );

    const button = screen.getByRole("button", {
      name: "More details for BTC, hyperliquid to lighter",
    });
    expect(button.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(button);

    const hideButton = screen.getByRole("button", {
      name: "Hide details for BTC, hyperliquid to lighter",
    });
    expect(hideButton.getAttribute("aria-expanded")).toBe("true");
    const panelId = hideButton.getAttribute("aria-controls");
    expect(document.getElementById(panelId as string)).not.toBeNull();
  });

  it("exposes each card as an article named by its symbol heading and route", () => {
    render(
      <OpportunityCard item={makeItem()} updatedAt={"2026-01-01T00:00:00Z"} now={new Date()} />
    );

    expect(screen.getByRole("heading", { level: 2, name: "BTC" })).toBeTruthy();
    expect(screen.getByRole("article", { name: /BTC.*hyperliquid.*to.*lighter/i })).toBeTruthy();
  });

  it("keeps button and card names unique when the same symbol appears on two routes", () => {
    const base = makeItem();
    const other = {
      ...base,
      legs: (base.legs ?? []).map((leg) =>
        leg.side === "short" ? { ...leg, venue: "bybit" } : leg
      ),
    };

    render(
      <>
        <OpportunityCard item={makeItem()} updatedAt={"2026-01-01T00:00:00Z"} now={new Date()} />
        <OpportunityCard item={other} updatedAt={"2026-01-01T00:00:00Z"} now={new Date()} />
      </>
    );

    expect(
      screen.getByRole("button", { name: "More details for BTC, hyperliquid to lighter" })
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "More details for BTC, hyperliquid to bybit" })
    ).toBeTruthy();
    expect(screen.getByRole("article", { name: /BTC.*hyperliquid.*lighter/i })).toBeTruthy();
    expect(screen.getByRole("article", { name: /BTC.*hyperliquid.*bybit/i })).toBeTruthy();
  });

  it("keeps bps and score under the expert disclosure", () => {
    const item = makeItem();
    item.status = "ready";
    render(
      <OpportunityCard
        item={item}
        updatedAt={"2026-01-01T00:00:00Z"}
        now={new Date()}
        onExecute={() => {}}
      />
    );

    const article = screen.getByRole("article");
    const collapsed = article.textContent ?? "";
    expect(collapsed).toContain("Buy");
    expect(collapsed).toContain("Sell");
    expect(collapsed).toContain("% / year before fees");
    expect(collapsed).toContain("Risk:");
    expect(screen.getByRole("button", { name: /Open trade/ }).textContent).toContain("Open");
    expect(collapsed).not.toMatch(/bps/i);
    expect(collapsed).not.toMatch(/score/i);

    fireEvent.click(screen.getByRole("button", { name: /more details/i }));

    const expanded = article.textContent ?? "";
    expect(expanded).toMatch(/bps/i);
    expect(expanded).toMatch(/score/i);
  });

  it("hides Open position and warns when the two prices look like different coins", () => {
    const item = makeItem();
    const long = item.legs?.find((leg) => leg.side === "long")?.venue ?? "";
    const short = item.legs?.find((leg) => leg.side === "short")?.venue ?? "";
    item.microstructure_by_exchange = {
      [long]: { mid: "1.98" },
      [short]: { mid: "0.087" },
    } as OpportunityItem["microstructure_by_exchange"];
    render(
      <OpportunityCard
        item={item}
        updatedAt={"2026-01-01T00:00:00Z"}
        now={new Date()}
        onExecute={() => {}}
      />
    );
    expect(screen.getByRole("alert").textContent).toContain("Probably not the same coin");
    expect(screen.queryByRole("button", { name: /Open trade/ })).toBeNull();
  });
});
