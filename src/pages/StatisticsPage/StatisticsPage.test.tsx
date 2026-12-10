import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import StatisticsPage from "./StatisticsPage";
import { PublicApiError } from "../../api/public";
import {
  usePublicCorrelation,
  usePublicOpportunities,
  usePublicStatus,
} from "../../hooks/usePublicData";

vi.mock("../../hooks/usePublicData", () => ({
  usePublicStatus: vi.fn(),
  usePublicOpportunities: vi.fn(),
  usePublicCorrelation: vi.fn(),
}));

const mockedStatus = vi.mocked(usePublicStatus);
const mockedOpportunities = vi.mocked(usePublicOpportunities);
const mockedCorrelation = vi.mocked(usePublicCorrelation);

function result<T>(data: T | null, error: PublicApiError | null = null) {
  return {
    data,
    error,
    loading: false,
    fetching: false,
    refetch: vi.fn(),
    fetchedAt: 0,
  } as never;
}

const status = {
  started_at: "2026-10-10T09:00:00+00:00",
  uptime_s: 7200,
  last_updated_at: new Date().toISOString(),
  poll_count_total: 100,
  poll_count_success: 98,
  poll_count_failed: 2,
  active_exchanges: ["hyperliquid", "lighter", "bybit"],
  exchanges: {
    hyperliquid: { last_poll_ok: true, ws_connected: true, ws_healthy: true },
    lighter: { last_poll_ok: true, ws_connected: true, ws_healthy: false },
    bybit: { last_poll_ok: false, ws_connected: false, ws_healthy: false },
  },
  screener_raw_candidates: 120,
  screener_post_cost_candidates: 60,
  screener_validated_candidates: 12,
  screener_ready_candidates: 2,
  screener_reason_severity_counts: { watching: 7, blocked: 3 },
};

const opportunity = (status: string, extra: Record<string, unknown> = {}) => ({
  symbol: "BTC",
  status,
  strategy_type: "funding_arbitrage",
  legs: [],
  liquidity_tier: "H",
  depth_quality: "A",
  reasons: [],
  ...extra,
});

const opportunities = {
  count: 3,
  ready_count: 1,
  updated_at: null,
  opportunities: [
    opportunity("ready"),
    opportunity("watching", {
      liquidity_tier: "M",
      reasons: [{ code: "persistence_insufficient", severity: "watching" }],
    }),
    opportunity("blocked", {
      liquidity_tier: "L",
      depth_quality: "D",
      reasons: [{ code: "stale_data", severity: "blocked" }],
    }),
  ],
};

const correlation = {
  count: 2,
  threshold: 0.7,
  window_hours: 24,
  pairs: [
    { symbol_a: "BTC", symbol_b: "ETH", correlation: 0.91, above_threshold: true },
    { symbol_a: "BTC", symbol_b: "SOL", correlation: 0.4, above_threshold: false },
  ],
};

function renderPage() {
  return render(
    <MemoryRouter>
      <StatisticsPage />
    </MemoryRouter>
  );
}

describe("StatisticsPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockedStatus.mockReturnValue(result(status));
    mockedOpportunities.mockReturnValue(result(opportunities));
    mockedCorrelation.mockReturnValue(result(correlation));
  });

  it("shows venue sources with their state spelled out", () => {
    renderPage();

    const venues = within(screen.getByRole("list", { name: "Venue data sources" }));
    expect(venues.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "BybitUnavailable",
      "HyperliquidLive stream",
      "LighterREST fallback",
    ]);
    expect(screen.getByText("1 of 3")).toBeTruthy();
    expect(screen.getByText("1 on REST fallback")).toBeTruthy();
  });

  it("shows the screening funnel without treating reason rows as deals", () => {
    renderPage();

    const funnel = within(screen.getByRole("list", { name: "Screening funnel" }));
    expect(funnel.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Candidates found120",
      "Positive after costs60",
      "Validated12",
      "Ready2",
    ]);
    expect(screen.queryByText(/7 watching, 3 blocked/)).toBeNull();
    expect(screen.queryByText(/Held back by a rule/)).toBeNull();
  });

  it("grades current routes and names the most common reasons in plain language", () => {
    renderPage();

    const decision = within(screen.getByRole("list", { name: "Deals by decision" }));
    expect(decision.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Ready1 33%",
      "Watching1 33%",
      "Blocked1 33%",
    ]);
    const reasons = within(screen.getByRole("list", { name: "Common reasons" }));
    expect(reasons.getByText("Market data is stale")).toBeTruthy();
    expect(reasons.getByText("Edge has not persisted long enough")).toBeTruthy();
    expect(reasons.getAllByText("1 mention")).toHaveLength(2);
  });

  it("counts deals in the payload, not reason rows", () => {
    mockedOpportunities.mockReturnValue(
      result({
        count: 99,
        ready_count: 99,
        updated_at: null,
        opportunities: [
          opportunity("ready"),
          opportunity("watching", {
            reasons: [
              { code: "persistence_insufficient", severity: "watching" },
              { code: "funding_flips", severity: "watching" },
            ],
          }),
          opportunity("blocked", {
            reasons: [
              { code: "stale_data", severity: "blocked" },
              { code: "real_fee_unavailable", severity: "blocked" },
            ],
          }),
        ],
      })
    );
    renderPage();

    const headline = screen.getByText("3 deals: 1 ready, 1 watching, 1 blocked.");
    const numbers = headline.textContent?.match(/\d+/g)?.map(Number) ?? [];
    expect(numbers[1] + numbers[2] + numbers[3]).toBe(numbers[0]);
    expect(numbers[0]).toBe(3);

    const decision = within(screen.getByRole("list", { name: "Deals by decision" }));
    expect(decision.getByRole("link", { name: /^Ready, 1\./ })).toBeTruthy();
    expect(decision.getByRole("link", { name: /^Watching, 1\./ })).toBeTruthy();
    expect(decision.getByRole("link", { name: /^Blocked, 1\./ })).toBeTruthy();

    const reasons = within(screen.getByRole("list", { name: "Common reasons" }));
    expect(reasons.getAllByText("1 mention")).toHaveLength(4);
    expect(screen.queryByText(/7 watching/)).toBeNull();
    expect(screen.queryByText(/3 blocked/)).toBeNull();
    expect(screen.queryByText(/^99/)).toBeNull();
  });

  it("summarises correlated pairs", () => {
    renderPage();

    expect(screen.getByText(/1 of 2 symbol pairs move together/)).toBeTruthy();
    expect(screen.getByText("BTC / ETH")).toBeTruthy();
    expect(screen.queryByText("BTC / SOL")).toBeNull();
  });

  it("explains a closed public channel instead of showing raw errors", () => {
    mockedStatus.mockReturnValue(result(null, new PublicApiError("/public/status", 401)));
    mockedOpportunities.mockReturnValue(
      result(null, new PublicApiError("/public/opportunities", 401))
    );
    mockedCorrelation.mockReturnValue(result(null, new PublicApiError("/public/correlation", 401)));
    renderPage();

    const alerts = screen.getAllByRole("alert");
    expect(alerts).toHaveLength(3);
    expect(alerts[0].textContent).toContain("Public data is not open on this deployment");
    expect(screen.getByRole("heading", { level: 1, name: "Statistics" })).toBeTruthy();
    expect(screen.queryByText(/401/)).toBeNull();
  });

  it("links the cards, venues, decision bars and reasons to Deals and Health", () => {
    renderPage();

    expect(screen.getByRole("link", { name: /^Deals in this list/ }).getAttribute("href")).toBe(
      "/"
    );
    expect(screen.getByRole("link", { name: /^Ready after validation/ }).getAttribute("href")).toBe(
      "/?status=ready"
    );
    expect(screen.getByRole("link", { name: /^Bybit, Unavailable/ }).getAttribute("href")).toBe(
      "/status"
    );
    expect(screen.getByRole("link", { name: /^Blocked, 1\./ }).getAttribute("href")).toBe(
      "/?status=blocked"
    );
    expect(screen.getByRole("link", { name: /^Market data is stale/ }).getAttribute("href")).toBe(
      "/?status=blocked"
    );
    expect(screen.getByRole("link", { name: /^Edge has not persisted/ }).getAttribute("href")).toBe(
      "/?status=watching"
    );
    expect(screen.queryByRole("link", { name: /^Uptime/ })).toBeNull();
  });
});
