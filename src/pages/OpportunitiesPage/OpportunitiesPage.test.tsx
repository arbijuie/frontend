import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import OpportunitiesPage from "./OpportunitiesPage";

const mockUseOpportunities = vi.fn();
const mockUseStatus = vi.fn();
const mockUseMePreferences = vi.fn();
const mockUseTelegramSubscription = vi.fn();
const mockUpdateTelegramSubMutate = vi.fn();
const mockOpportunitiesList = vi.fn();
const mockUpdateMePreferencesMutate = vi.fn();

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
  useUpdateMePreferences: () => ({
    mutate: mockUpdateMePreferencesMutate,
    isPending: false,
  }),
}));

vi.mock("../../hooks/useTelegramSubscription", () => ({
  useTelegramSubscription: () => mockUseTelegramSubscription(),
  useUpdateTelegramSubscription: () => ({
    mutate: mockUpdateTelegramSubMutate,
    isPending: false,
  }),
}));

vi.mock("../../hooks/useOpportunities", () => ({
  useOpportunities: (options?: unknown) => mockUseOpportunities(options),
}));

vi.mock("../../api/config", async () => {
  const actual = await vi.importActual<typeof import("../../api/config")>("../../api/config");
  return { ...actual };
});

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
vi.mock("../../components/StatsGrid/StatsGrid", () => ({
  default: () => <div data-testid="stats-grid" />,
}));

vi.mock("../../components/OpportunitiesList/OpportunitiesList", async () => {
  const actual = await vi.importActual<
    typeof import("../../components/OpportunitiesList/OpportunitiesList")
  >("../../components/OpportunitiesList/OpportunitiesList");
  return {
    ...actual,
    default: (props: unknown) => {
      mockOpportunitiesList(props);
      return <div data-testid="opportunities-list" />;
    },
  };
});

vi.mock("../../components/OpportunityCardSkeleton/OpportunityCardSkeleton", () => ({
  default: () => <div data-testid="skeleton" />,
}));

vi.mock("../../components/EmptyState/EmptyState", () => ({
  default: ({
    title,
    description,
    actionHref,
    actionLabel,
    children,
  }: {
    title: string;
    description?: string;
    actionHref?: string;
    actionLabel?: string;
    children?: React.ReactNode;
  }) => (
    <div>
      <div>{title}</div>
      {description && <div>{description}</div>}
      {children}
      {actionHref && actionLabel ? <a href={actionHref}>{actionLabel}</a> : null}
    </div>
  ),
}));

vi.mock("../../components/FloatingRefreshButton/FloatingRefreshButton", () => ({
  default: ({ onClick }: { onClick: () => void }) => (
    <button onClick={onClick} aria-label="Refresh opportunities">
      Refresh opportunities
    </button>
  ),
}));

vi.mock("../../components/RuntimeKnobsCard/RuntimeKnobsCard", () => ({
  default: () => <div data-testid="runtime-knobs" />,
}));

vi.mock("../../components/PipelineDiagnosticsHint/PipelineDiagnosticsHint", () => ({
  default: () => <div data-testid="pipeline-hint" />,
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
  default: () => <div data-testid="transport-indicator" />,
}));

function renderPage(initialUrl = "/") {
  return render(
    <MemoryRouter initialEntries={[initialUrl]}>
      <OpportunitiesPage />
    </MemoryRouter>
  );
}

function openExperts() {
  fireEvent.click(screen.getByText(/For experts/i));
}

function feed(opportunities: unknown[], extra: Record<string, unknown> = {}) {
  return {
    data: {
      count: opportunities.length,
      ready_count: opportunities.filter((item) => (item as { status?: string }).status === "ready")
        .length,
      updated_at: "2026-01-01T00:00:00Z",
      opportunities,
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
    retryConnection: vi.fn(),
    ...extra,
  };
}

describe("OpportunitiesPage", () => {
  beforeEach(() => {
    mockUseOpportunities.mockReset();
    mockUseStatus.mockReset();
    mockUseMePreferences.mockReset();
    mockUseTelegramSubscription.mockReset();
    mockUpdateTelegramSubMutate.mockReset();
    mockOpportunitiesList.mockReset();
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
        count: 1,
        ready_count: 1,
        updated_at: "2026-01-01T00:00:00Z",
        opportunities: [{}],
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
      retryConnection: vi.fn(),
    });
  });

  it("uses unfiltered opportunities by default", () => {
    renderPage();

    expect(mockUseOpportunities).toHaveBeenNthCalledWith(1, { strategyTypes: undefined });
    expect(screen.queryByLabelText("Filter deals by strategy")).toBeNull();
    openExperts();
    expect(screen.getByText("strategy: all")).toBeTruthy();
  });

  it("applies selected strategy filter via hook options", () => {
    renderPage();
    openExperts();

    fireEvent.change(screen.getByLabelText("Filter deals by strategy"), {
      target: { value: "cash_and_carry" },
    });

    const lastCall = mockUseOpportunities.mock.calls[mockUseOpportunities.mock.calls.length - 1];
    expect(lastCall[0]).toEqual({ strategyTypes: ["cash_and_carry"] });
    expect(screen.getByText("strategy: cash_and_carry")).toBeTruthy();
  });

  it("restores the strategy filter from the URL on load", () => {
    renderPage("/?strategy=basis_convergence");

    expect(mockUseOpportunities).toHaveBeenNthCalledWith(1, {
      strategyTypes: ["basis_convergence"],
    });
    openExperts();
    expect(screen.getByText("strategy: basis_convergence")).toBeTruthy();
  });

  it("does not show the Reset filters button when nothing has changed", () => {
    renderPage();

    expect(screen.queryByRole("button", { name: /reset filters/i })).toBeNull();
  });

  it("shows Reset filters once a filter changes, and clears it back to defaults on click", () => {
    renderPage("/?strategy=basis_convergence");
    openExperts();

    expect(screen.getByRole("button", { name: /reset filters/i })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /reset filters/i }));

    expect(screen.getByText("strategy: all")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /reset filters/i })).toBeNull();
  });

  it("shows Telegram launch hint on 401 when no runtime auth context is present", () => {
    mockUseOpportunities.mockReturnValue({
      data: null,
      error: "GET /opportunities failed: 401",
      loading: false,
      fetching: false,
      refetch: vi.fn().mockResolvedValue({ data: null }),
      transportState: "disconnected",
      reconnectAttempt: 0,
      authRetryAttempt: 0,
      authStatus: "failed",
      authRetryAfterSeconds: null,
      authDetail: null,
      retryConnection: vi.fn(),
    });

    renderPage();

    expect(screen.getByText(/requires Telegram session auth/i)).toBeTruthy();
  });

  it("does not show Telegram launch hint on non-401 errors", () => {
    mockUseOpportunities.mockReturnValue({
      data: null,
      error: "GET /opportunities failed: 500",
      loading: false,
      fetching: false,
      refetch: vi.fn().mockResolvedValue({ data: null }),
      transportState: "disconnected",
      reconnectAttempt: 0,
      authRetryAttempt: 0,
      authStatus: "failed",
      authRetryAfterSeconds: null,
      authDetail: null,
      retryConnection: vi.fn(),
    });

    renderPage();

    expect(screen.queryByText(/requires Telegram session auth/i)).toBeNull();
  });

  it("shows active runtime strategy summary when status strategy counters are present", () => {
    mockUseStatus.mockReturnValue({
      data: {
        screener_drop_counters_by_strategy: {
          cash_and_carry: { raw_candidates: 0 },
          basis_convergence: { raw_candidates: 0 },
        },
      },
    });

    renderPage();
    openExperts();

    expect(screen.getByText("runtime strategies: Cash and carry, Basis convergence")).toBeTruthy();
  });

  it("warns when selected strategy is not active in runtime", () => {
    mockUseStatus.mockReturnValue({
      data: {
        screener_drop_counters_by_strategy: {
          cash_and_carry: { raw_candidates: 0 },
        },
      },
    });
    mockUseOpportunities.mockReturnValue({
      data: {
        count: 0,
        ready_count: 0,
        updated_at: "2026-01-01T00:00:00Z",
        opportunities: [],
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
      retryConnection: vi.fn(),
    });

    renderPage("/?strategy=basis_convergence");

    expect(screen.getByText(/Selected strategy is not active in runtime/i)).toBeTruthy();
  });

  it("disables execution actions when personalized feed is active", () => {
    mockUseOpportunities.mockReturnValue({
      data: {
        count: 1,
        ready_count: 1,
        updated_at: "2026-01-01T00:00:00Z",
        opportunities: [{ symbol: "BTC", status: "ready" }],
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
      retryConnection: vi.fn(),
      personalized: true,
    });

    renderPage();
    openExperts();

    const lastProps = mockOpportunitiesList.mock.calls[mockOpportunitiesList.mock.calls.length - 1]?.[0] as
      | { onExecute?: unknown }
      | undefined;
    expect(lastProps?.onExecute).toBeUndefined();
    expect(screen.getByText(/profile:\s*personalized/i)).toBeTruthy();
    expect(screen.getByText(/This list is a preview for your chosen style/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Use shared list" }));
    expect(mockUpdateMePreferencesMutate).toHaveBeenCalledWith({
      preset: null,
      runbook_overrides: {},
    });
  });

  it("shows three ready deals and status tiles without expert controls until the disclosure is opened", () => {
    mockUseOpportunities.mockReturnValue(
      feed([
        { symbol: "AAA", status: "ready" },
        { symbol: "BBB", status: "ready" },
        { symbol: "CCC", status: "ready" },
      ])
    );

    renderPage();

    expect(screen.getByText("Ready to enter now: 3")).toBeTruthy();
    expect(screen.getByTestId("stats-grid")).toBeTruthy();
    expect(screen.queryByLabelText("Filter deals by strategy")).toBeNull();
    expect(screen.queryByLabelText("Sort deals by")).toBeNull();
    expect(screen.queryByLabelText("Search by symbol")).toBeNull();

    openExperts();

    expect(screen.getByLabelText("Filter deals by strategy")).toBeTruthy();
    expect(screen.getByLabelText("Sort deals by")).toBeTruthy();
    expect(screen.getByLabelText("Search by symbol")).toBeTruthy();
    const props = mockOpportunitiesList.mock.calls.at(-1)?.[0] as {
      readyLimit?: number;
      showControls?: boolean;
    };
    expect(props.readyLimit).toBeUndefined();
    expect(props.showControls).toBe(false);
  });

  it("keeps a wrong-token deal out of the list while the hook payload still has it", () => {
    const legs = [
      { side: "long", venue: "lighter" },
      { side: "short", venue: "extended" },
    ];
    const prl = {
      symbol: "PRL",
      status: "ready",
      strategy_type: "funding_arbitrage",
      basis_bps: 8,
      legs,
      microstructure_by_exchange: {
        lighter: { mid: "1.98" },
        extended: { mid: "0.087" },
      },
    };
    const btc = {
      symbol: "BTC",
      status: "ready",
      strategy_type: "funding_arbitrage",
      basis_bps: 8,
      legs,
      microstructure_by_exchange: {
        lighter: { mid: "100" },
        extended: { mid: "101" },
      },
    };
    mockUseOpportunities.mockReturnValue(feed([prl, btc]));

    renderPage();

    expect(screen.getByText("Ready to enter now: 1")).toBeTruthy();
    const passed = mockOpportunitiesList.mock.calls.at(-1)?.[0] as {
      items: { symbol: string }[];
    };
    expect(passed.items.map((item) => item.symbol)).toEqual(["BTC"]);
    const payload = mockUseOpportunities.mock.results.at(-1)?.value as {
      data: { opportunities: { symbol: string }[] };
    };
    expect(payload.data.opportunities.map((item) => item.symbol)).toEqual(["PRL", "BTC"]);
  });

  it("does not count a Ready wrong-token pair on the Blocked tile", () => {
    const prl = {
      symbol: "PRL",
      status: "ready",
      strategy_type: "funding_arbitrage",
      funding_diff_apr: 12,
      basis_bps: 8,
      legs: [
        { side: "long", venue: "lighter" },
        { side: "short", venue: "extended" },
      ],
      microstructure_by_exchange: {
        lighter: { mid: "1.98" },
        extended: { mid: "0.087" },
      },
    };
    mockUseOpportunities.mockReturnValue(feed([prl]));
    renderPage();
    openExperts();
    expect(screen.getByRole("heading", { name: "Wrong-token pairs" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Blocked pairs" })).toBeNull();
    expect(
      screen.getByText(
        "These pairs are hidden from the trader list because the two venue prices look like different coins. The card still shows Ready, On watch, or Blocked."
      )
    ).toBeTruthy();
  });

  it("shows the ready-empty banner and still mounts the board with on-watch/blocked columns", () => {
    mockUseOpportunities.mockReturnValue(
      feed([
        {
          symbol: "AAA",
          status: "watching",
          reasons: [
            { code: "real_fee_unavailable", message: "fee bps score", severity: "watching" },
          ],
        },
        {
          symbol: "BBB",
          status: "watching",
          reasons: [{ code: "real_fee_unavailable", message: "fee", severity: "watching" }],
        },
        {
          symbol: "CCC",
          status: "blocked",
          reasons: [{ code: "score_below_min", message: "score 1bps", severity: "blocked" }],
        },
      ])
    );

    renderPage();

    expect(screen.getByText("No deals ready yet")).toBeTruthy();
    expect(
      screen.getByText("2 on watch. Fee data is missing.")
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: "Why so few" }).getAttribute("href")).toBe("#trust");
    expect(screen.queryByText(/configured thresholds/i)).toBeNull();
    expect(screen.queryByRole("button", { name: /notify/i })).toBeNull();
    // Board stays mounted so status tiles can switch columns (Waiting/Blocked/Ready).
    expect(mockOpportunitiesList).toHaveBeenCalled();
    const passed = mockOpportunitiesList.mock.calls.at(-1)?.[0] as {
      statusFilter: string;
      showBlocked?: boolean;
    };
    expect(passed.statusFilter).toBe("all");
    expect(passed.showBlocked).toBe(false);
  });

  it("says the server is starting until the first prices arrive", () => {
    mockUseOpportunities.mockReturnValue(
      feed([], {
        data: { count: 0, ready_count: 0, updated_at: null, opportunities: [] },
        transportState: "starting",
      })
    );

    renderPage();

    expect(screen.getByText("Server is starting")).toBeTruthy();
    expect(screen.queryByText("No deals ready yet")).toBeNull();
  });

  it("keeps the normal empty state when starting but prices are already loaded", () => {
    mockUseOpportunities.mockReturnValue(feed([], { transportState: "starting" }));

    renderPage();

    expect(screen.getByText("No deals ready yet")).toBeTruthy();
    // Fully empty All feed: banner only — do not also mount the list empty state.
    expect(mockOpportunitiesList).not.toHaveBeenCalled();
  });

  it("renders the list empty state instead of a blank page when a filter matches zero deals", () => {
    mockUseOpportunities.mockReturnValue(feed([]));
    render(
      <MemoryRouter initialEntries={["/?status=watching"]}>
        <OpportunitiesPage />
      </MemoryRouter>
    );

    expect(screen.getByTestId("opportunities-list")).toBeTruthy();
  });

  it("filters user-hidden deals from the feed and links to unhide them", () => {
    mockUseMePreferences.mockReturnValue({
      data: { hidden_deals: ["BTC:hyperliquid:lighter"] },
    });
    mockUseOpportunities.mockReturnValue(
      feed([
        {
          symbol: "BTC",
          status: "ready",
          legs: [
            { side: "long", venue: "hyperliquid" },
            { side: "short", venue: "lighter" },
          ],
        },
        {
          symbol: "ETH",
          status: "ready",
          legs: [
            { side: "long", venue: "hyperliquid" },
            { side: "short", venue: "lighter" },
          ],
        },
      ])
    );

    renderPage();

    expect(screen.getByText("Ready to enter now: 1")).toBeTruthy();
    const passed = mockOpportunitiesList.mock.calls.at(-1)?.[0] as {
      items: { symbol: string }[];
    };
    expect(passed.items.map((item) => item.symbol)).toEqual(["ETH"]);
    expect(screen.getByRole("link", { name: "Manage hidden deals" }).getAttribute("href")).toBe(
      "/settings/display-alerts#hidden-deals"
    );
  });

  it("offers Notify me in Telegram on empty state when the user can manage alerts", () => {
    mockUseTelegramSubscription.mockReturnValue({
      data: { available: true, can_manage: true, subscribed: false },
      loading: false,
      error: null,
      available: true,
      canManage: true,
      subscribed: false,
    });
    mockUseOpportunities.mockReturnValue(feed([]));

    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Notify me in Telegram" }));
    expect(mockUpdateTelegramSubMutate).toHaveBeenCalledWith(true, expect.any(Object));
  });

  it("scrolls to the trust block once when status arrives, then leaves later refreshes alone", () => {
    const scroll = vi.fn();
    HTMLElement.prototype.scrollIntoView = scroll;
    mockUseStatus.mockReturnValue({ data: null });
    const view = renderPage("/#trust");
    expect(scroll).toHaveBeenCalled();
    scroll.mockClear();

    mockUseStatus.mockReturnValue({ data: { uptime_seconds: 1 } });
    view.rerender(
      <MemoryRouter initialEntries={["/#trust"]}>
        <OpportunitiesPage />
      </MemoryRouter>
    );
    expect(scroll).toHaveBeenCalledTimes(1);
    scroll.mockClear();

    mockUseStatus.mockReturnValue({ data: { uptime_seconds: 32 } });
    view.rerender(
      <MemoryRouter initialEntries={["/#trust"]}>
        <OpportunitiesPage />
      </MemoryRouter>
    );
    expect(scroll).not.toHaveBeenCalled();
  });
});
