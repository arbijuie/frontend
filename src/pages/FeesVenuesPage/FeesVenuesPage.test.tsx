import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ConfigResponse, StatusResponse } from "../../api/types";
import { POLL_INTERVAL_MS } from "../../api/config";
import { useConfig } from "../../hooks/useConfig";
import { useStatus } from "../../hooks/useStatus";
import FeesVenuesPage from "./FeesVenuesPage";

vi.mock("../../hooks/useConfig", () => ({
  useConfig: vi.fn(),
}));

vi.mock("../../hooks/useStatus", () => ({
  useStatus: vi.fn(),
}));

const mockedUseConfig = vi.mocked(useConfig);
const mockedUseStatus = vi.mocked(useStatus);

function makeConfig(): ConfigResponse {
  return {
    hl_wallet_address: "0x75E2319a4ba5a5d094Feddaa031b19170814A13a",
    hl_wallet_configured: true,
    hl_taker_fee_per_side: 0.035,
    lighter_taker_fee_per_side: 0,
    screener_active_venues: "hyperliquid,aster,extended,lighter,bybit",
    hl_ws_book_max_coins: 120,
    screener_hl_book_concurrency: 16,
    screener_book_fetch_budget_s: 25,
    active_exchanges: ["hyperliquid", "aster", "extended", "lighter", "bybit"],
  } as unknown as ConfigResponse;
}

function makeStatus(): StatusResponse {
  return {
    venue_fees: {
      hyperliquid: {
        source_state: "real_rest",
        coverage: "complete",
        live_taker_fee_per_side: 0.041,
        live_taker_fee_min: 0.041,
        live_taker_fee_max: 0.041,
        config_fallback_taker_fee_per_side: 0.035,
        live_symbol_count: 1,
        missing_real_fee: 0,
        missing_real_fee_causes: {},
        missing_symbols: [],
        failure_detail: null,
      },
      aster: {
        source_state: "config",
        coverage: "none",
        live_taker_fee_per_side: null,
        live_taker_fee_min: null,
        live_taker_fee_max: null,
        config_fallback_taker_fee_per_side: 0.04,
        live_symbol_count: 0,
        missing_real_fee: 242,
        missing_real_fee_causes: { user_fees_fetch_failed: 242 },
        missing_symbols: [],
        failure_detail:
          "aster: commissionRate returned HTTP 400 (code -5050: This function can only be used after deposit.)",
      },
      extended: {
        source_state: "real_rest",
        coverage: "complete",
        live_taker_fee_per_side: 0.035,
        config_fallback_taker_fee_per_side: 0.035,
        live_symbol_count: 427,
        missing_real_fee: 0,
        missing_real_fee_causes: {},
        missing_symbols: [],
      },
      lighter: {
        source_state: "real_rest",
        coverage: "partial",
        live_taker_fee_per_side: 0,
        live_taker_fee_min: 0,
        live_taker_fee_max: 0,
        config_fallback_taker_fee_per_side: 0,
        live_symbol_count: 216,
        missing_real_fee: 3,
        missing_real_fee_causes: { symbol_fee_missing: 3 },
        missing_symbols: ["FOO", "BAR", "BAZ"],
      },
      bybit: {
        source_state: "real_rest",
        coverage: "complete",
        live_taker_fee_per_side: 0.055,
        config_fallback_taker_fee_per_side: 0.055,
        live_symbol_count: 300,
        missing_real_fee: 0,
        missing_real_fee_causes: {},
        missing_symbols: [],
      },
    },
  } as unknown as StatusResponse;
}

describe("FeesVenuesPage", () => {
  beforeEach(() => {
    mockedUseConfig.mockReturnValue({
      data: makeConfig(),
      error: null,
      loading: false,
      fetching: false,
      refetch: vi.fn(),
    });
    mockedUseStatus.mockReturnValue({
      data: makeStatus(),
      error: null,
      loading: false,
      fetching: false,
      refetch: vi.fn(),
      fetchedAt: Date.now(),
    });
  });

  it("polls config like Status instead of caching it forever", () => {
    render(<FeesVenuesPage />);
    expect(mockedUseConfig).toHaveBeenCalledWith({
      staleTime: 0,
      refetchInterval: POLL_INTERVAL_MS,
    });
  });

  it("shows live fees for all five venues and keeps the Hyperliquid wallet lookup", () => {
    render(<FeesVenuesPage />);

    expect(screen.getByText("Hyperliquid wallet (fee lookup)")).toBeTruthy();
    expect(screen.getByText("0x75E2319a4ba5a5d094Feddaa031b19170814A13a")).toBeTruthy();
    expect(screen.getByText("Hyperliquid live taker fee (per side)")).toBeTruthy();
    expect(screen.getByText("0.041 %")).toBeTruthy();
    expect(screen.getAllByText("real_rest").length).toBeGreaterThan(0);
    expect(screen.getByText("Aster live taker fee (per side)")).toBeTruthy();
    expect(screen.getByText("Extended live taker fee (per side)")).toBeTruthy();
    expect(screen.getByText("Lighter live taker fee (per side)")).toBeTruthy();
    expect(screen.getByText("Bybit live taker fee (per side)")).toBeTruthy();
    expect(screen.getByText("Lighter missing-symbol coverage")).toBeTruthy();
    expect(screen.getByText("FOO, BAR, BAZ")).toBeTruthy();
    expect(screen.getByText("symbol_fee_missing (3)")).toBeTruthy();
    expect(screen.getByText("user_fees_fetch_failed (242)")).toBeTruthy();
    expect(screen.getByText(/code -5050/)).toBeTruthy();
    expect(screen.getByText(/maker is not shown as a live fee/i)).toBeTruthy();
    expect(screen.queryByText(/Hyperliquid taker fee \(per side\)/)).toBeNull();
    expect(screen.queryByText(/maker fee \(per side\)/i)).toBeNull();
    expect(screen.getAllByText(/Settings fallback \(not live\)/).length).toBe(5);
  });
});
