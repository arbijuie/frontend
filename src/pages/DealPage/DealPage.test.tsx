import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import DealPage from "./DealPage";
import { useOpportunities } from "../../hooks/useOpportunities";
import { useStatus } from "../../hooks/useStatus";
import { useConfig } from "../../hooks/useConfig";
import { useMePreferences } from "../../hooks/useMePreferences";
import {
  useTelegramSubscription,
  useUpdateTelegramSubscription,
} from "../../hooks/useTelegramSubscription";

vi.mock("../../hooks/useOpportunities", () => ({ useOpportunities: vi.fn() }));
vi.mock("../../hooks/useStatus", () => ({ useStatus: vi.fn() }));
vi.mock("../../hooks/useConfig", () => ({ useConfig: vi.fn() }));
vi.mock("../../hooks/useMePreferences", () => ({ useMePreferences: vi.fn() }));
vi.mock("../../hooks/useTelegramSubscription", () => ({
  useTelegramSubscription: vi.fn(),
  useUpdateTelegramSubscription: vi.fn(),
}));
const mockUpdatePreferencesMutate = vi.fn();
const mockUpdateTelegramSubMutate = vi.fn();
vi.mock("../../hooks/useUpdateMePreferences", () => ({
  useUpdateMePreferences: () => ({
    mutate: mockUpdatePreferencesMutate,
    isPending: false,
  }),
}));
vi.mock("../../components/ExecutionSheet/ExecutionSheet", () => ({
  default: () => <div>Execution sheet</div>,
}));

const mocked = vi.mocked(useOpportunities);
const mockedStatus = vi.mocked(useStatus);
const mockedConfig = vi.mocked(useConfig);
const mockedMePreferences = vi.mocked(useMePreferences);
const mockedTelegramSub = vi.mocked(useTelegramSubscription);
const mockedUpdateTelegramSub = vi.mocked(useUpdateTelegramSubscription);

function allowTrading() {
  mockedStatus.mockReturnValue({
    data: {
      execution_entries_stopped: false,
      stop_trading: { state: "running" },
      vooi_route: { enabled: true, state: "ready" },
    },
    loading: false,
    error: null,
    fetching: false,
    refetch: vi.fn(),
    fetchedAt: 0,
  } as never);
  mockedConfig.mockReturnValue({
    data: { exec_enabled: true, exec_dry_run: true },
    loading: false,
    error: null,
    fetching: false,
    refetch: vi.fn(),
  } as never);
  mockedMePreferences.mockReturnValue({
    data: {
      selected_preset: null,
      runbook_overrides: {},
      hidden_deals: [],
    },
    loading: false,
    error: null,
    fetching: false,
    refetch: vi.fn(),
  } as never);
  mockedTelegramSub.mockReturnValue({
    data: null,
    loading: false,
    error: null,
    fetching: false,
    refetch: vi.fn(),
    available: false,
    canManage: false,
    subscribed: false,
  } as never);
  mockedUpdateTelegramSub.mockReturnValue({
    mutate: mockUpdateTelegramSubMutate,
    isPending: false,
  } as never);
}

function deal(overrides: Record<string, unknown> = {}) {
  return {
    symbol: "ETH",
    status: "blocked",
    legs: [
      { side: "long", venue: "binance" },
      { side: "short", venue: "lighter" },
    ],
    funding_diff_apr: 18.25,
    total_cost_bps: 20,
    hours_to_breakeven: null,
    min_profitable_hours: 96,
    effective_hold_hours: 720,
    long_rate_apr: 2,
    short_rate_apr: 20.25,
    basis_bps: 5,
    combined_score: 12,
    funding_edge_bps: 4,
    fee_impact_bps: 15,
    slippage_impact_bps: 5,
    strategy_type: "funding_arbitrage",
    strategy_profile_id: "baseline-v1",
    recommended_size_usd: 1000,
    reasons: [{ code: "execution_disabled", message: "x" }],
    microstructure_by_exchange: { binance: { mid: "2500" }, lighter: { mid: "2501" } },
    ...overrides,
  };
}

function renderAt(path: string, items: unknown[], personalized = false) {
  allowTrading();
  mocked.mockReturnValue({
    data: { opportunities: items, updated_at: "2026-10-19T12:00:00Z" },
    loading: false,
    error: null,
    personalized,
  } as never);
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/deals/:symbol/:long/:short" element={<DealPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe("DealPage", () => {
  it("shows the plain summary, both sides and the reasons", () => {
    renderAt("/deals/ETH/binance/lighter", [deal()]);
    expect(screen.getByRole("heading", { level: 1, name: "ETH" })).toBeTruthy();
    expect(screen.getByText("What you keep after fees, per year")).toBeTruthy();
    expect(screen.getByText("≈ +15.82% / year")).toBeTruthy();
    expect(screen.getByText("+18.25% / year")).toBeTruthy();
    expect(screen.getByText("+15.82% / year after fees")).toBeTruthy();
    expect(screen.getByText("0.20%")).toBeTruthy();
    expect(screen.getByText("4 days")).toBeTruthy();
    expect(screen.getByRole("region", { name: "Buy on binance" }).textContent).toContain(
      "$2500.00"
    );
    expect(screen.getByText("Why it is blocked")).toBeTruthy();
    expect(screen.getByText("Trading is turned off in settings")).toBeTruthy();
    expect(
      screen.getByText("What would make it ready: Trading is turned off in settings.")
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Enter in test mode|Open position/ })).toBeNull();
  });

  it("does not advertise gross APR as keep when the hold window is missing", () => {
    renderAt("/deals/ETH/binance/lighter", [deal({ effective_hold_hours: null })]);
    expect(screen.getByText("Payout difference, per year")).toBeTruthy();
    expect(screen.getByText("≈ +18.25% / year")).toBeTruthy();
    expect(screen.queryByText("What you keep after fees, per year")).toBeNull();
    expect(screen.queryByText(/after fees/)).toBeNull();
  });

  it("keeps the after-fee figure when the entry gap is already favourable", () => {
    renderAt("/deals/ETH/binance/lighter", [
      deal({ hours_to_breakeven: null, min_profitable_hours: 96, status: "ready", reasons: [] }),
    ]);
    expect(screen.getByText("What you keep after fees, per year")).toBeTruthy();
    expect(screen.getByText("≈ +15.82% / year")).toBeTruthy();
    expect(screen.getByText("+15.82% / year after fees")).toBeTruthy();
    expect(screen.getByText("4 days")).toBeTruthy();
    expect(screen.getByRole("region", { name: "Try a deal size" })).toBeTruthy();
  });

  it("does not treat a missing cost payoff as trustworthy", () => {
    renderAt("/deals/ETH/binance/lighter", [
      deal({ hours_to_breakeven: 96, min_profitable_hours: null }),
    ]);
    expect(screen.getByText("Payout difference, per year")).toBeTruthy();
    expect(screen.getByText("Unknown until fees and payoff are trustworthy")).toBeTruthy();
    expect(screen.queryByText(/after fees/)).toBeNull();
    expect(
      screen.getByText("The size calculator stays hidden until fees and payoff are trustworthy.")
    ).toBeTruthy();
  });

  it("does not present an after-fee keep when fees are missing", () => {
    renderAt("/deals/ETH/binance/lighter", [
      deal({
        status: "watching",
        reasons: [{ code: "real_fee_unavailable", message: "fee missing", severity: "watching" }],
      }),
    ]);
    expect(screen.getByText("Payout difference, per year")).toBeTruthy();
    expect(screen.getByText("Unknown until fees and payoff are trustworthy")).toBeTruthy();
    expect(screen.queryByText(/after fees/)).toBeNull();
    expect(screen.getByText("≈ +18.25% / year")).toBeTruthy();
    expect(
      screen.getByText("The size calculator stays hidden until fees and payoff are trustworthy.")
    ).toBeTruthy();
  });

  it("estimates income for the chosen deal size", () => {
    renderAt("/deals/ETH/binance/lighter", [deal()]);
    const estimate = screen.getByRole("region", { name: "Try a deal size" });
    expect(estimate.textContent).toContain("$0.50");
    expect(estimate.textContent).toContain("−$2.00");
    expect(estimate.textContent).toContain("$13.00");
    fireEvent.click(screen.getByRole("button", { name: "$5,000" }));
    expect(estimate.textContent).toContain("$65.00");
  });

  it("turns off opening when it is probably not the same coin", () => {
    renderAt("/deals/ETH/binance/lighter", [
      deal({ microstructure_by_exchange: { binance: { mid: "1.98" }, lighter: { mid: "0.087" } } }),
    ]);
    expect(screen.getByRole("alert").textContent).toContain("Probably not the same coin");
    expect(screen.queryByRole("button", { name: /Open position|Enter in test mode/ })).toBeNull();
  });

  it("opens the trade sheet only for a Ready dry-run deal", () => {
    const { unmount } = renderAt("/deals/ETH/binance/lighter", [deal()]);
    expect(screen.queryByRole("button", { name: /Open position|Enter in test mode/ })).toBeNull();
    expect(
      screen.getByText("What would make it ready: Trading is turned off in settings.")
    ).toBeTruthy();
    unmount();
    renderAt("/deals/ETH/binance/lighter", [deal({ status: "ready", reasons: [] })]);
    expect(screen.queryByRole("button", { name: /Open position/ })).toBeNull();
    expect(screen.getByText("No real money is used")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Enter in test mode" }));
    expect(screen.getByText("Execution sheet")).toBeTruthy();
  });

  it("hides Open when stop-trading is latched even for Ready deals", () => {
    mockedStatus.mockReturnValue({
      data: {
        execution_entries_stopped: false,
        stop_trading: { state: "stopped" },
        vooi_route: { enabled: true, state: "ready" },
      },
      loading: false,
      error: null,
      fetching: false,
      refetch: vi.fn(),
      fetchedAt: 0,
    } as never);
    mockedConfig.mockReturnValue({
      data: { exec_enabled: true },
      loading: false,
      error: null,
      fetching: false,
      refetch: vi.fn(),
    } as never);
    mocked.mockReturnValue({
      data: {
        opportunities: [deal({ status: "ready", reasons: [] })],
        updated_at: "2026-10-19T12:00:00Z",
      },
      loading: false,
      error: null,
      personalized: false,
    } as never);
    render(
      <MemoryRouter initialEntries={["/deals/ETH/binance/lighter"]}>
        <Routes>
          <Route path="/deals/:symbol/:long/:short" element={<DealPage />} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.queryByRole("button", { name: /Open position|Enter in test mode/ })).toBeNull();
    expect(screen.getByText(/stopped for safety/i)).toBeTruthy();
  });

  it("explains when the deal has left the list", () => {
    renderAt("/deals/BTC/binance/lighter", [deal()]);
    expect(screen.getByText("This deal is no longer in the list")).toBeTruthy();
  });

  it("hides Open position for personalized feed and offers switching to the shared list", () => {
    mockUpdatePreferencesMutate.mockReset();
    renderAt("/deals/ETH/binance/lighter", [deal({ status: "ready", reasons: [] })], true);
    expect(screen.queryByRole("button", { name: /Open position|Enter in test mode/ })).toBeNull();
    expect(screen.getByText(/This list is a preview\. Open from the shared list\./i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Use shared list" }));
    expect(mockUpdatePreferencesMutate).toHaveBeenCalledWith({
      preset: null,
      runbook_overrides: {},
    });
  });

  it("names a live ready deal without test-mode copy", () => {
    allowTrading();
    mockedConfig.mockReturnValue({
      data: { exec_enabled: true, exec_dry_run: false },
      loading: false,
      error: null,
      fetching: false,
      refetch: vi.fn(),
    } as never);
    mocked.mockReturnValue({
      data: {
        opportunities: [deal({ status: "ready", reasons: [] })],
        updated_at: "2026-10-19T12:00:00Z",
      },
      loading: false,
      error: null,
      personalized: false,
    } as never);
    render(
      <MemoryRouter initialEntries={["/deals/ETH/binance/lighter"]}>
        <Routes>
          <Route path="/deals/:symbol/:long/:short" element={<DealPage />} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.queryByRole("button", { name: /Open position/ })).toBeNull();
    expect(screen.queryByText("No real money is used")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Enter with real money" }));
    expect(screen.getByText("Execution sheet")).toBeTruthy();
  });

  it("lets the trader hide a wrong-token deal and unhide it when already hidden", () => {
    mockUpdatePreferencesMutate.mockReset();
    renderAt("/deals/ETH/binance/lighter", [
      deal({ microstructure_by_exchange: { binance: { mid: "1.98" }, lighter: { mid: "0.087" } } }),
    ]);

    fireEvent.click(screen.getByRole("button", { name: "Hide this deal" }));
    expect(mockUpdatePreferencesMutate).toHaveBeenCalledWith(
      { hidden_deals: ["ETH:binance:lighter"] },
      expect.any(Object)
    );
  });

  it("shows Notify me when ready on a watched deal only when Telegram alerts can be managed", () => {
    mockUpdateTelegramSubMutate.mockReset();
    allowTrading();
    mockedTelegramSub.mockReturnValue({
      data: { available: true, can_manage: true, subscribed: false },
      loading: false,
      error: null,
      fetching: false,
      refetch: vi.fn(),
      available: true,
      canManage: true,
      subscribed: false,
    } as never);
    mocked.mockReturnValue({
      data: {
        opportunities: [deal({ status: "watching" })],
        updated_at: "2026-10-19T12:00:00Z",
      },
      loading: false,
      error: null,
      personalized: false,
    } as never);

    render(
      <MemoryRouter initialEntries={["/deals/ETH/binance/lighter"]}>
        <Routes>
          <Route path="/deals/:symbol/:long/:short" element={<DealPage />} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole("button", { name: "Notify me when ready" }));
    expect(mockUpdateTelegramSubMutate).toHaveBeenCalledWith(true, expect.any(Object));
  });
});
