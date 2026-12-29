import switchStyles from "../../components/Switch/Switch.module.scss";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AutomationPage from "./AutomationPage";
import { useAutomation, useAutomationControl } from "../../hooks/useAutomation";
import type { AutomationModeItem, AutomationOverviewResponse } from "../../api/types";

vi.mock("../../hooks/useAutomation", () => ({
  useAutomation: vi.fn(),
  useAutomationControl: vi.fn(),
}));

let mockConfigData: Record<string, unknown> = {
  default_order_size_usd: 500,
  max_correlated_positions: 3,
  min_score_bps: 8,
};

vi.mock("../../hooks/useConfig", () => ({
  useConfig: () => ({
    data: mockConfigData,
    loading: false,
    error: null,
    fetching: false,
    refetch: vi.fn(),
  }),
}));

vi.mock("./AutomationDecisionLogs", () => ({
  default: () => <section aria-label="Decision logs">Decision logs mock</section>,
}));

vi.mock("../../components/FloatingRefreshButton/FloatingRefreshButton", () => ({
  default: ({ label }: { label: string }) => <button type="button">{label}</button>,
}));

const mockedUseAutomation = vi.mocked(useAutomation);
const mockedUseAutomationControl = vi.mocked(useAutomationControl);

function makeMode(overrides: Partial<AutomationModeItem> = {}): AutomationModeItem {
  return {
    kind: "entry",
    enabled: true,
    paused: false,
    paused_at: null,
    pause_reason: null,
    paused_by: null,
    state: "armed",
    blockers: [],
    last_run_at: "2026-10-02T12:00:00Z",
    actions_total: 2,
    failures_total: 0,
    last_action_at: "2026-10-02T11:59:00Z",
    last_action_symbol: "BTC",
    last_action_outcome: "active",
    ...overrides,
  };
}

function makeOverview(
  overrides: Partial<AutomationOverviewResponse> = {}
): AutomationOverviewResponse {
  return {
    checked_at: "2026-10-02T12:00:05Z",
    entry: makeMode(),
    exit: makeMode({ kind: "exit", last_action_symbol: null, last_action_outcome: null }),
    posture: {
      exec_enabled: true,
      exec_dry_run: true,
      gate_passed: true,
      gate_reason: "",
      entries_stopped: false,
      consecutive_rollbacks: 0,
      guardrail_entry_blocks: [],
      guardrail_last_evaluated_at: null,
      open_positions: 1,
      can_arm_live_entry: false,
    },
    recent_entries: [
      {
        symbol: "BTC",
        strategy_type: "funding_arbitrage",
        long_exchange: "hyperliquid",
        short_exchange: "lighter",
        score_bps: 42.5,
        action: "enter",
        reasons: [],
        evaluated_at: "2026-10-02T11:59:00Z",
        outcome: "active",
        attempt_id: "a1",
      },
    ],
    recent_exits: [],
    control_log: [],
    ...overrides,
  };
}

function mockHooks(data: AutomationOverviewResponse | null, mutate = vi.fn()) {
  mockedUseAutomation.mockReturnValue({
    data,
    error: null,
    loading: false,
    fetching: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useAutomation>);
  mockedUseAutomationControl.mockReturnValue({
    mutate,
    isPending: false,
    error: null,
  } as unknown as ReturnType<typeof useAutomationControl>);
  return mutate;
}

function renderPage() {
  return render(
    <MemoryRouter>
      <AutomationPage />
    </MemoryRouter>
  );
}

function autoSwitch(): HTMLInputElement {
  return screen.getByRole("switch", {
    name: "Enter and exit deals automatically",
  }) as HTMLInputElement;
}

describe("AutomationPage", () => {
  beforeEach(() => {
    mockConfigData = {
      default_order_size_usd: 500,
      max_correlated_positions: 3,
      min_score_bps: 8,
    };
  });

  it("shows one switch, test mode, style and three limits", () => {
    mockHooks(makeOverview());
    renderPage();

    expect(autoSwitch().checked).toBe(true);
    expect(autoSwitch().className).toBe(switchStyles.switch);
    expect(screen.queryByRole("heading", { level: 2, name: "Auto-entry" })).toBeNull();
    expect(screen.queryByRole("heading", { level: 2, name: "Auto-exit" })).toBeNull();
    expect(screen.getByText("Test mode. No real money is used.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Real money" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Test" })).toBeNull();
    expect(screen.getByRole("link", { name: "Style" }).getAttribute("href")).toBe(
      "/settings/display-alerts#style"
    );
    const limits = screen.getByRole("group", { name: "Limits" });
    expect(limits.textContent).toContain("Deal size");
    expect(limits.textContent).toContain("$500.00");
    expect(limits.textContent).toContain("Correlated deals cap");
    expect(limits.textContent).toContain("3");
    expect(limits.textContent).toContain("Minimum income");
    expect(limits.textContent).toContain("0.08%");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    const logs = screen.getByText("Entry and exit decision logs").closest("details");
    expect(logs?.open).toBe(false);
  });

  it("moves entry and exit logs under a disclosure", () => {
    mockHooks(makeOverview());
    renderPage();

    fireEvent.click(screen.getByText("Entry and exit decision logs"));
    expect(document.body.textContent).toMatch(/expected edge 0\.4[23]%/);
    expect(screen.getByText("Decision logs mock")).toBeTruthy();
  });

  it("explains why the switch cannot arm and links to Deals trust", () => {
    const overview = makeOverview({
      entry: makeMode({ state: "paused", paused: true }),
      exit: makeMode({ kind: "exit", state: "paused", paused: true }),
    });
    overview.posture = {
      ...overview.posture,
      gate_passed: false,
      gate_reason: "acceptance_evidence_missing",
      entries_stopped: true,
      consecutive_rollbacks: 3,
      guardrail_entry_blocks: ["margin"],
    };
    mockHooks(overview);
    renderPage();

    const banner = screen.getByRole("alert");
    expect(banner.textContent).toContain("acceptance evidence missing");
    expect(banner.textContent).toContain("3 failed openings in a row");
    expect(banner.textContent).toContain('Safety rule "Margin" stops new deals.');
    expect(screen.getByRole("link", { name: "See why on Deals" }).getAttribute("href")).toBe(
      "/#trust"
    );
    expect(autoSwitch().disabled).toBe(true);
    expect(screen.queryByRole("heading", { name: "Auto-entry" })).toBeNull();
  });

  it("pauses both modes from the one switch", () => {
    const mutate = mockHooks(makeOverview());
    renderPage();

    fireEvent.click(autoSwitch());
    expect(mutate).toHaveBeenCalledWith({
      target: "all",
      action: "pause",
      reason: "Turned off from Auto",
    });
  });

  it("resumes both modes in test mode without the real-money sheet", () => {
    const mutate = mockHooks(
      makeOverview({
        entry: makeMode({ paused: true, state: "paused" }),
        exit: makeMode({ kind: "exit", paused: true, state: "paused" }),
      })
    );
    renderPage();

    fireEvent.click(autoSwitch());
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(mutate).toHaveBeenCalledWith({ target: "all", action: "resume", reason: "" });
  });

  it("renders an empty state before the first answer", () => {
    mockHooks(null);
    renderPage();
    expect(screen.getByText("No auto-trading data yet")).toBeTruthy();
  });

  it("asks for real-money confirmation before arming auto in live mode", () => {
    const overview = makeOverview({
      entry: makeMode({ paused: true, state: "paused", paused_by: "op", pause_reason: "news" }),
      exit: makeMode({ kind: "exit", paused: true, state: "paused" }),
    });
    overview.posture = { ...overview.posture, exec_enabled: true, exec_dry_run: false };
    const mutate = mockHooks(overview);
    renderPage();

    fireEvent.click(autoSwitch());
    const confirm = screen.getByRole("button", { name: "Use real money" }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    expect(screen.getByRole("dialog").textContent).toContain("Deal size");
    fireEvent.click(screen.getByRole("checkbox", { name: "I understand the risks" }));
    expect(confirm.disabled).toBe(false);
    fireEvent.click(confirm);
    expect(mutate).toHaveBeenCalledWith({ target: "all", action: "resume", reason: "" });
  });

  it("stays in test mode when real-money arming is cancelled", () => {
    const overview = makeOverview({
      entry: makeMode({ paused: true, state: "paused" }),
      exit: makeMode({ kind: "exit", paused: true, state: "paused" }),
    });
    overview.posture = { ...overview.posture, exec_dry_run: false };
    const mutate = mockHooks(overview);
    renderPage();

    fireEvent.click(autoSwitch());
    fireEvent.click(screen.getByRole("button", { name: "Stay in test mode" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(mutate).not.toHaveBeenCalled();
  });

  it("does not offer a Real money switch on the trader Auto screen", () => {
    mockHooks(makeOverview());
    renderPage();
    expect(screen.queryByRole("button", { name: "Real money" })).toBeNull();
    expect(screen.getByText("Test mode. No real money is used.")).toBeTruthy();
  });

  it("does not mount the sheet while auto stays in test mode", () => {
    mockHooks(makeOverview());
    renderPage();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByRole("button", { name: "Use real money" })).toBeNull();
  });

  it("does not repeat the trading-off reason in the hold banner", () => {
    const overview = makeOverview({
      entry: makeMode({ blockers: ["execution_disabled"], state: "blocked" }),
      exit: makeMode({ kind: "exit", blockers: ["execution_disabled"], state: "blocked" }),
    });
    overview.posture = { ...overview.posture, exec_enabled: false };
    mockHooks(overview);
    renderPage();

    const banner = screen.getByRole("alert").textContent ?? "";
    expect(banner).toContain(
      "Trading is turned off in settings, so the bot cannot open or close deals."
    );
    expect(banner.split("Trading is turned off in settings").length - 1).toBe(1);
  });

  it("keeps the switch off when auto-trading is turned off in settings", () => {
    mockHooks(
      makeOverview({
        entry: makeMode({ enabled: false, state: "disabled" }),
        exit: makeMode({ kind: "exit", enabled: false, state: "disabled" }),
      })
    );
    renderPage();

    expect(autoSwitch().checked).toBe(false);
    expect(autoSwitch().disabled).toBe(true);
    expect(screen.getByRole("alert").textContent).toContain(
      "Can't turn on: auto-trading is turned off in settings."
    );
    expect(screen.getByRole("link", { name: "See why on Deals" }).getAttribute("href")).toBe(
      "/#trust"
    );
  });

  it("keeps the switch active and pauseable when only auto-entry is running", () => {
    const mutate = mockHooks(
      makeOverview({
        entry: makeMode({ enabled: true, paused: false, state: "armed" }),
        exit: makeMode({ kind: "exit", enabled: false, paused: false, state: "disabled" }),
      })
    );
    renderPage();

    expect(autoSwitch().checked).toBe(true);
    expect(autoSwitch().disabled).toBe(false);
    fireEvent.click(autoSwitch());
    expect(mutate).toHaveBeenCalledWith({
      target: "all",
      action: "pause",
      reason: "Turned off from Auto",
    });
  });

  it("says the server is already in real money without offering a switch", () => {
    const overview = makeOverview();
    overview.posture = { ...overview.posture, exec_dry_run: false };
    mockHooks(overview);
    renderPage();

    expect(screen.getByText("This server is already in real money.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Test" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Real money" })).toBeNull();
  });

  it("shows No cap when max_correlated_positions is 0 and surfaces entry blockers", () => {
    mockConfigData = {
      default_order_size_usd: 500,
      max_correlated_positions: 0,
      min_score_bps: 8,
    };
    mockHooks(
      makeOverview({
        entry: makeMode({
          state: "blocked",
          blockers: ["execution_restore_failed"],
        }),
      })
    );
    renderPage();

    expect(screen.getByRole("group", { name: "Limits" }).textContent).toContain("No cap");
    expect(screen.getByRole("alert").textContent).toContain("Execution restore failed");
  });

  it("opens the real-money sheet only when a live server arms Auto", () => {
    const overview = makeOverview({
      entry: makeMode({ paused: true, state: "paused" }),
      exit: makeMode({ kind: "exit", paused: true, state: "paused" }),
    });
    overview.posture = { ...overview.posture, exec_dry_run: false };
    mockHooks(overview);
    renderPage();

    fireEvent.click(autoSwitch());
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});
