import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import OpportunitiesPage from "./OpportunitiesPage";
import type { OpportunityItem } from "../../api/types";

const mockUseOpportunities = vi.fn();
const mockUseStatus = vi.fn();
const mockUseMePreferences = vi.fn();
const mockUseTelegramSubscription = vi.fn();

vi.mock("../../hooks/usePageTitle", () => ({
  usePageTitle: vi.fn(),
}));

vi.mock("../../hooks/useNow", () => ({
  useNow: () => new Date("2026-01-01T00:00:00Z"),
}));

vi.mock("../../hooks/useTransientFlag", () => ({
  useTransientFlag: () => ({ flag: false, trigger: vi.fn() }),
}));

vi.mock("../../hooks/useStatus", () => ({
  useStatus: () => mockUseStatus(),
}));

vi.mock("../../hooks/useConfig", () => ({
  useConfig: () => ({ data: null }),
}));

vi.mock("../../hooks/useMePreferences", () => ({
  useMePreferences: () => mockUseMePreferences(),
}));

vi.mock("../../hooks/useUpdateMePreferences", () => ({
  useUpdateMePreferences: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock("../../hooks/useTelegramSubscription", () => ({
  useTelegramSubscription: () => mockUseTelegramSubscription(),
  useUpdateTelegramSubscription: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock("../../hooks/useOpportunities", () => ({
  useOpportunities: () => mockUseOpportunities(),
}));

vi.mock("../../api/telegram-session", () => ({
  hasTelegramWebAppContext: vi.fn(() => false),
}));

vi.mock("../../api/opportunities", () => ({
  OPPORTUNITY_STRATEGY_TYPES: ["cash_and_carry", "basis_convergence"],
  OPPORTUNITY_STRATEGY_LABEL: {
    cash_and_carry: "Cash and carry",
    basis_convergence: "Basis convergence",
  },
}));

vi.mock("../../components/OpportunityCard/OpportunityCard", () => ({
  default: ({ item }: { item: OpportunityItem }) => (
    <div data-testid="opportunity-card">{`${item.symbol}:${item.status}`}</div>
  ),
}));

vi.mock("../../components/RuntimeKnobsCard/RuntimeKnobsCard", () => ({
  default: () => null,
}));

vi.mock("../../components/PipelineDiagnosticsHint/PipelineDiagnosticsHint", () => ({
  default: () => null,
}));

vi.mock("../../components/WelcomeHint/WelcomeHint", () => ({
  default: () => null,
}));

vi.mock("../../components/DealsHealthExperts/DealsHealthExperts", () => ({
  default: () => <div>Health experts mock</div>,
}));

vi.mock("../../components/DealsTrustBlock/DealsTrustBlock", () => ({
  default: () => <div id="trust">Trust mock</div>,
}));

vi.mock("../../components/TransportIndicator/TransportIndicator", () => ({
  default: () => null,
}));

vi.mock("../../components/FloatingRefreshButton/FloatingRefreshButton", () => ({
  default: () => null,
}));

function item(symbol: string, status: OpportunityItem["status"]): OpportunityItem {
  return {
    symbol,
    strategy_type: "funding_arbitrage",
    strategy_profile_id: "baseline-v1",
    legs: [
      {
        instrument_kind: "perp",
        venue: "hyperliquid",
        venue_native_symbol: symbol,
        normalized_symbol: symbol,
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
        venue_native_symbol: symbol,
        normalized_symbol: symbol,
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
    depth_source_state_by_exchange: { hyperliquid: "real_rest", lighter: "real_rest" },
    fee_source_state_by_exchange: { hyperliquid: "real_rest", lighter: "real_rest" },
    effective_taker_fee_by_exchange: { hyperliquid: 0.035, lighter: 0.001 },
    long_hours_to_next_funding: 0.5,
    short_hours_to_next_funding: 0.2,
    funding_timing_asymmetry_hours: 0.3,
    funding_timing_penalty_bps: 0,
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
    status,
    reasons: [],
  };
}

const ITEMS = [
  item("READY1", "ready"),
  item("READY2", "ready"),
  item("WATCH1", "watching"),
  item("WATCH2", "watching"),
  item("WATCH3", "watching"),
  item("BLOCK1", "blocked"),
];

function renderPage(initialUrl = "/") {
  return render(
    <MemoryRouter initialEntries={[initialUrl]}>
      <OpportunitiesPage />
    </MemoryRouter>
  );
}

describe("OpportunitiesPage status filter switching", () => {
  beforeEach(() => {
    mockUseStatus.mockReturnValue({ data: null });
    mockUseMePreferences.mockReturnValue({ data: { hidden_deals: [] } });
    mockUseTelegramSubscription.mockReturnValue({
      data: null,
      loading: false,
      error: null,
      available: false,
      canManage: false,
      subscribed: false,
    });
    mockUseOpportunities.mockReturnValue({
      data: {
        count: ITEMS.length,
        ready_count: 2,
        updated_at: "2026-01-01T00:00:00Z",
        opportunities: ITEMS,
      },
      error: null,
      loading: false,
      fetching: false,
      refetch: vi.fn().mockResolvedValue({ data: null }),
      transportState: "connected",
      reconnectAttempt: 0,
      authRetryAttempt: 0,
      authStatus: "ok",
      authRetryAfterSeconds: null,
      authDetail: null,
      transportDetail: null,
      retryConnection: vi.fn(),
      personalized: false,
    });
  });

  afterEach(() => {
    // jsdom has no scrollIntoView, so drop the stub instead of leaking it into other tests.
    Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
  });

  function stubScroll() {
    const scroll = vi.fn();
    HTMLElement.prototype.scrollIntoView = scroll;
    return scroll;
  }

  function isBefore(first: HTMLElement, second: HTMLElement) {
    return Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);
  }

  it("shows status tiles on the main Deals page without opening experts", () => {
    renderPage();

    expect(screen.getByRole("group", { name: "Filter deals by status" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Show on watch deals (3)" })).toBeTruthy();
  });

  it("switches Watching → Ready → Blocked and updates the list", () => {
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Show on watch deals (3)" }));
    expect(
      screen.getByRole("button", { name: "Show on watch deals (3)" }).getAttribute("aria-pressed")
    ).toBe("true");
    expect(screen.getAllByTestId("opportunity-card").map((node) => node.textContent)).toEqual([
      "WATCH1:watching",
      "WATCH2:watching",
      "WATCH3:watching",
    ]);

    fireEvent.click(screen.getByRole("button", { name: "Show ready deals (2)" }));
    expect(
      screen.getByRole("button", { name: "Show ready deals (2)" }).getAttribute("aria-pressed")
    ).toBe("true");
    expect(screen.getAllByTestId("opportunity-card").map((node) => node.textContent)).toEqual([
      "READY1:ready",
      "READY2:ready",
    ]);

    fireEvent.click(screen.getByRole("button", { name: "Show blocked deals (1)" }));
    expect(
      screen.getByRole("button", { name: "Show blocked deals (1)" }).getAttribute("aria-pressed")
    ).toBe("true");
    expect(screen.getByText("Blocked pairs stay under For experts")).toBeTruthy();
    expect(screen.getByText("Health experts mock")).toBeTruthy();
    expect(screen.getAllByTestId("opportunity-card").map((node) => node.textContent)).toEqual([
      "BLOCK1:blocked",
    ]);
  });

  it("keeps the board mounted with zero Ready so Watching/Blocked tiles switch columns", () => {
    mockUseOpportunities.mockReturnValue({
      data: {
        count: 4,
        ready_count: 0,
        updated_at: "2026-01-01T00:00:00Z",
        opportunities: [
          item("WATCH1", "watching"),
          item("WATCH2", "watching"),
          item("WATCH3", "watching"),
          item("BLOCK1", "blocked"),
        ],
      },
      error: null,
      loading: false,
      fetching: false,
      refetch: vi.fn().mockResolvedValue({ data: null }),
      transportState: "connected",
      reconnectAttempt: 0,
      authRetryAttempt: 0,
      authStatus: "ok",
      authRetryAfterSeconds: null,
      authDetail: null,
      transportDetail: null,
      retryConnection: vi.fn(),
      personalized: false,
    });

    renderPage();

    expect(screen.getByText("No deals ready yet")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Expand on watch column (3)" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Expand blocked column (1)" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Show blocked deals (1)" }));
    expect(
      screen.getByRole("button", { name: "Show blocked deals (1)" }).getAttribute("aria-pressed")
    ).toBe("true");
    expect(screen.getByText("Blocked pairs stay under For experts")).toBeTruthy();
    expect(screen.getByText("Health experts mock")).toBeTruthy();
    expect(screen.getAllByTestId("opportunity-card").map((node) => node.textContent)).toEqual([
      "BLOCK1:blocked",
    ]);

    fireEvent.click(screen.getByRole("button", { name: "Show on watch deals (3)" }));
    expect(screen.queryByText("Health experts mock")).toBeNull();
    expect(screen.getAllByTestId("opportunity-card").map((node) => node.textContent)).toEqual([
      "WATCH1:watching",
      "WATCH2:watching",
      "WATCH3:watching",
    ]);

    fireEvent.click(screen.getByRole("button", { name: "Show all deals (3)" }));
    expect(screen.getByRole("button", { name: "Expand on watch column (3)" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Expand blocked column (1)" })).toBeNull();
  });

  it("leads from the Blocked tile straight to the blocked pairs, above the expert panels", () => {
    const scroll = stubScroll();
    renderPage();
    expect(scroll).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Show blocked deals (1)" }));

    const blocked = screen.getByRole("region", { name: "Blocked pairs" });
    expect(isBefore(blocked, screen.getByText("Health experts mock"))).toBe(true);
    expect(scroll.mock.contexts).toEqual([blocked]);
  });

  it("does not scroll again when deals refresh or For experts is reopened", () => {
    const scroll = stubScroll();
    const view = renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Show blocked deals (1)" }));
    scroll.mockClear();

    const current = mockUseOpportunities();
    mockUseOpportunities.mockReturnValue({
      ...current,
      data: { ...current.data, opportunities: [...ITEMS, item("BLOCK2", "blocked")] },
    });
    view.rerender(
      <MemoryRouter>
        <OpportunitiesPage />
      </MemoryRouter>
    );
    expect(screen.getByText("BLOCK2:blocked")).toBeTruthy();

    fireEvent.click(screen.getByText(/For experts:/));
    expect(screen.queryByRole("region", { name: "Blocked pairs" })).toBeNull();
    fireEvent.click(screen.getByText(/For experts:/));
    expect(screen.getByRole("region", { name: "Blocked pairs" })).toBeTruthy();

    expect(scroll).not.toHaveBeenCalled();
  });

  it("scrolls to For experts when there is no blocked pair to show", () => {
    const scroll = stubScroll();
    const current = mockUseOpportunities();
    mockUseOpportunities.mockReturnValue({
      ...current,
      data: { ...current.data, opportunities: [item("READY1", "ready")] },
    });
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Show blocked deals (0)" }));

    expect(screen.queryByRole("region", { name: "Blocked pairs" })).toBeNull();
    expect(scroll.mock.contexts).toEqual([screen.getByText(/For experts:/).closest("details")]);
  });

  it("keeps the expert panels first when For experts is opened without the Blocked tile", () => {
    const scroll = stubScroll();
    renderPage();

    fireEvent.click(screen.getByText(/For experts:/));

    const blocked = screen.getByRole("region", { name: "Blocked pairs" });
    expect(isBefore(screen.getByText("Health experts mock"), blocked)).toBe(true);
    expect(scroll).not.toHaveBeenCalled();
  });

  it("does not count a Ready wrong-token pair on the Blocked tile", () => {
    const prl = {
      ...item("PRL", "ready"),
      legs: [
        { ...item("PRL", "ready").legs![0], venue: "lighter" },
        { ...item("PRL", "ready").legs![1], venue: "extended" },
      ],
      microstructure_by_exchange: {
        lighter: { mid: "1.98" },
        extended: { mid: "0.087" },
      },
    };
    mockUseOpportunities.mockReturnValue({
      data: {
        count: 2,
        ready_count: 2,
        updated_at: "2026-01-01T00:00:00Z",
        opportunities: [prl, item("BTC", "ready")],
      },
      error: null,
      loading: false,
      fetching: false,
      refetch: vi.fn().mockResolvedValue({ data: null }),
      transportState: "connected",
      reconnectAttempt: 0,
      authRetryAttempt: 0,
      authStatus: "ok",
      authRetryAfterSeconds: null,
      authDetail: null,
      transportDetail: null,
      retryConnection: vi.fn(),
      personalized: false,
    });

    renderPage();

    expect(screen.getByRole("button", { name: "Show ready deals (1)" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Show blocked deals (0)" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Show all deals (1)" })).toBeTruthy();
  });
});
