import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import SettingsScreenerPanel from "./SettingsScreenerPanel";
import {
  type ConfigResponse,
  TEST_HYPERLIQUID_TAKER_FEE,
  TEST_LIGHTER_TAKER_FEE,
  TEST_TAKER_FEE_BY_EXCHANGE,
} from "../../api/types";
import { useConfig } from "../../hooks/useConfig";
import { useUpdateConfig } from "../../hooks/useUpdateConfig";
import { useUpdateMePreferences } from "../../hooks/useUpdateMePreferences";
import { useMePreferences } from "../../hooks/useMePreferences";

vi.mock("../../hooks/useConfig", () => ({
  useConfig: vi.fn(),
}));

vi.mock("../../hooks/useUpdateConfig", () => ({
  useUpdateConfig: vi.fn(),
}));

vi.mock("../../hooks/useMePreferences", () => ({
  useMePreferences: vi.fn(),
}));

vi.mock("../../hooks/useUpdateMePreferences", () => ({
  useUpdateMePreferences: vi.fn(),
}));

vi.mock("../../components/ConfigAccordion/ConfigAccordion", () => ({
  default: () => <div>Config accordion mock</div>,
}));

const mockedUseConfig = vi.mocked(useConfig);
const mockedUseUpdateConfig = vi.mocked(useUpdateConfig);
const mockedUseMePreferences = vi.mocked(useMePreferences);
const mockedUseUpdateMePreferences = vi.mocked(useUpdateMePreferences);

function renderPanel(
  props: { personalVisibleFields?: readonly string[]; hideExperts?: boolean } = {}
) {
  return render(
    <MemoryRouter>
      {/* Personal group pages pass visible fields; default here keeps min_score_bps editable. */}
      <SettingsScreenerPanel personalVisibleFields={["min_score_bps"]} {...props} />
    </MemoryRouter>
  );
}

function makeConfig(overrides: Partial<ConfigResponse> = {}): ConfigResponse {
  return {
    api_host: "127.0.0.1",
    api_port: 8000,
    min_score_bps: 5,
    min_volume_24h: 100000,
    min_open_interest: 0,
    min_persistence_hours: 0,
    anti_churn_cooldown_s: 14400,
    anti_churn_score_multiplier: 1.5,
    hl_taker_fee_per_side: TEST_HYPERLIQUID_TAKER_FEE,
    hl_maker_fee_per_side: 0,
    lighter_taker_fee_per_side: TEST_LIGHTER_TAKER_FEE,
    lighter_maker_fee_per_side: 0,
    taker_fee_per_side_by_exchange: TEST_TAKER_FEE_BY_EXCHANGE,
    default_order_size_usd: 1000,
    max_entry_slippage_bps: 10,
    min_depth_quality: "B",
    portfolio_usd: 0,
    max_position_pct: 0.2,
    max_volume_fraction: 0.01,
    expected_hold_hours: 72,
    basis_weight: 0.5,
    basis_bonus_cap_bps: 80,
    basis_divergence_threshold_bps: 40,
    max_basis_divergence_hours: 0,
    basis_expansion_penalty_bps_per_hour: 0,
    hold_window_instability_scale: 0.35,
    liquidity_weight: 0,
    timing_penalty_bps_per_hour: 0,
    max_funding_timing_asymmetry_hours: 0,
    max_basis_bps: 0,
    max_basis_trend_bps_per_tick: 3,
    funding_ema_span_hours: 12,
    funding_avg_short_hours: 24,
    funding_avg_long_hours: 72,
    funding_instability_threshold: 1,
    funding_instability_min_std_apr: 5,
    funding_instability_multiplier: 0.5,
    max_reasonable_apr: 500,
    max_entry_adl_level: 3,
    require_isolated_margin: true,
    allow_unknown_margin_mode: false,
    correlation_threshold: 0.7,
    max_correlated_positions: 3,
    correlation_window_hours: 24,
    correlation_bucket_s: 300,
    correlation_min_samples: 30,
    loop_interval_s: 30,
    stale_data_s: 35,
    exec_enabled: false,
    exec_dry_run: true,
    exec_strategy_profile_id: "baseline-v1",
    exec_leg_retry_attempts: 2,
    exec_leg_retry_interval_s: 1,
    exec_stop_on_consecutive_rollbacks: 3,
    exec_stop_on_api_errors_per_window: 5,
    exec_api_error_window_s: 600,
    exec_stop_on_median_slippage_bps: 12,
    exec_slippage_sample_size: 5,
    exec_stop_on_stale_data_s: 60,
    exec_margin_alert_pct: 15,
    exec_margin_force_close_pct: 8,
    exec_adl_warn_quantile: 3,
    exec_adl_critical_quantile: 4,
    exec_recovery_cooldown_s: 900,
    exec_recovery_require_manual_ack: true,
    active_exchanges: ["hyperliquid", "lighter"],
    binance_base_url: "https://fapi.binance.com",
    aster_base_url: "https://fapi.asterdex.com",
    bybit_base_url: "https://api.bybit.com",
    extended_base_url: "https://api.starknet.extended.exchange",
    backtest_capture_enabled: false,
    backtest_entry_score_bps: 10,
    backtest_exit_score_bps: 3,
    backtest_replay_cycle_hours: 1,
    backtest_min_samples_per_symbol: 24,
    backtest_funding_decay_exit_ratio: 0.5,
    backtest_basis_reversal_exit: true,
    backtest_liquidity_drain_exit_ratio: 0.7,
    backtest_time_stop_hold_multiplier: 2,
    backtest_strategy_lock_path: "data/backtest_strategy_lock.json",
    backtest_gate_require_lock_for_execution: true,
    backtest_gate_min_win_rate: 0.55,
    backtest_gate_min_total_pnl_bps: 0,
    backtest_gate_max_drawdown_bps: 50,
    durable_snapshots_enabled: true,
    durable_snapshots_retention_days: 2,
    durable_snapshots_prune_interval_s: 300,
    durable_snapshots_recover_on_startup: true,
    durable_snapshots_recover_max_rows: 100000,
    backtest_history_gate_enabled: false,
    backtest_history_lookback_days: 90,
    backtest_history_min_win_rate: 0.6,
    backtest_history_min_closed_trades: 10,
    backtest_history_refresh_s: 300,
    runbook_config_fields: ["min_score_bps"],
    runbook_presets: {
      balanced: {
        min_score_bps: 8,
      },
    },
    ...overrides,
  } as unknown as ConfigResponse;
}

describe("SettingsScreenerPanel", () => {
  const refetch = vi.fn();

  beforeEach(() => {
    vi.resetAllMocks();
    mockedUseMePreferences.mockReturnValue({
      data: null,
      error: null,
      loading: false,
      fetching: false,
      refetch: vi.fn(),
    });
    mockedUseUpdateMePreferences.mockReturnValue({
      mutateAsync: vi.fn(),
      mutate: vi.fn(),
      isPending: false,
    } as never);
  });

  it("does not send legacy fee alias keys in PATCH payload", async () => {
    const mutateAsync = vi.fn().mockResolvedValue(makeConfig());

    mockedUseConfig.mockReturnValue({
      data: makeConfig(),
      error: null,
      loading: false,
      fetching: false,
      refetch,
    });
    mockedUseUpdateConfig.mockReturnValue({
      mutateAsync,
      isPending: false,
    } as never);

    renderPanel();

    const input = screen.getByLabelText("Minimum expected profit");
    fireEvent.change(input, { target: { value: "9" } });
    fireEvent.click(screen.getByRole("button", { name: /preview changes/i }));
    fireEvent.click(screen.getByRole("button", { name: /confirm & save/i }));

    await waitFor(() => {
      expect(mutateAsync).toHaveBeenCalledTimes(1);
    });

    const payload = mutateAsync.mock.calls[0][0] as Record<string, unknown>;
    expect(payload.persist).toBe(true);
    expect(payload.min_score_bps).toBe(9);
    expect("hl_fee_per_side" in payload).toBe(false);
    expect("lighter_fee_per_side" in payload).toBe(false);
  });

  it("saves manual personal profile overrides via /me/preferences", async () => {
    const mutateAsync = vi.fn().mockResolvedValue({
      selected_preset: null,
      runbook_overrides: { min_score_bps: 9 },
      effective_runbook_values: { min_score_bps: 9 },
      runbook_config_fields: ["min_score_bps"],
      runbook_presets: {},
      tutorial: {
        welcome_hint_dismissed: false,
        welcome_completed: false,
        onboarding_completed: false,
      },
      updated_at: null,
    });

    mockedUseConfig.mockReturnValue({
      data: makeConfig(),
      error: null,
      loading: false,
      fetching: false,
      refetch,
    });
    mockedUseUpdateConfig.mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);
    mockedUseMePreferences.mockReturnValue({
      data: {
        selected_preset: null,
        runbook_overrides: {},
        effective_runbook_values: { min_score_bps: 5 },
        runbook_config_fields: ["min_score_bps"],
        runbook_presets: {},
        tutorial: {
          welcome_hint_dismissed: false,
          welcome_completed: false,
          onboarding_completed: false,
        },
        updated_at: null,
      },
      error: null,
      loading: false,
      fetching: false,
      refetch: vi.fn(),
    });
    mockedUseUpdateMePreferences.mockReturnValue({
      mutateAsync,
      mutate: vi.fn(),
      isPending: false,
    } as never);

    renderPanel();

    fireEvent.change(screen.getAllByLabelText("Minimum expected profit")[0], {
      target: { value: "9" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save screener" }));

    await waitFor(() => {
      expect(mutateAsync).toHaveBeenCalledWith({
        preset: null,
        runbook_overrides: { min_score_bps: 9 },
      });
    });
  });

  it("clears manual overrides by saving the live runtime value with a null preset base", async () => {
    const mutateAsync = vi.fn().mockResolvedValue({
      selected_preset: null,
      runbook_overrides: {},
      effective_runbook_values: { min_score_bps: 5 },
      runbook_config_fields: ["min_score_bps"],
      runbook_presets: { balanced: { min_score_bps: 8 } },
      tutorial: {
        welcome_hint_dismissed: false,
        welcome_completed: false,
        onboarding_completed: false,
      },
      updated_at: null,
    });

    mockedUseConfig.mockReturnValue({
      data: makeConfig({ min_score_bps: 5 }),
      error: null,
      loading: false,
      fetching: false,
      refetch,
    });
    mockedUseUpdateConfig.mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);
    mockedUseMePreferences.mockReturnValue({
      data: {
        selected_preset: null,
        runbook_overrides: { min_score_bps: 9 },
        effective_runbook_values: { min_score_bps: 9 },
        runbook_config_fields: ["min_score_bps"],
        runbook_presets: { balanced: { min_score_bps: 8 } },
        tutorial: {
          welcome_hint_dismissed: false,
          welcome_completed: false,
          onboarding_completed: false,
        },
        updated_at: null,
      },
      error: null,
      loading: false,
      fetching: false,
      refetch: vi.fn(),
    });
    mockedUseUpdateMePreferences.mockReturnValue({
      mutateAsync,
      mutate: vi.fn(),
      isPending: false,
    } as never);

    renderPanel();

    // Match live runtime (5); override drops out of the PATCH payload.
    fireEvent.change(screen.getAllByLabelText("Minimum expected profit")[0], {
      target: { value: "5" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save screener" }));

    await waitFor(() => {
      expect(mutateAsync).toHaveBeenCalledWith({
        preset: null,
        runbook_overrides: {},
      });
    });
  });

  it("rebuilds runtime-based personal draft from refreshed config values", () => {
    const staleProfile = {
      selected_preset: null,
      runbook_overrides: {},
      effective_runbook_values: { min_score_bps: 5 },
      runbook_config_fields: ["min_score_bps"],
      runbook_presets: {},
      tutorial: {
        welcome_hint_dismissed: false,
        welcome_completed: false,
        onboarding_completed: false,
      },
      updated_at: null,
    };

    mockedUseConfig.mockReturnValue({
      data: makeConfig({ min_score_bps: 5 }),
      error: null,
      loading: false,
      fetching: false,
      refetch,
    });
    mockedUseUpdateConfig.mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);
    mockedUseMePreferences.mockReturnValue({
      data: staleProfile,
      error: null,
      loading: false,
      fetching: false,
      refetch: vi.fn(),
    });

    const { rerender } = renderPanel();
    expect(
      (screen.getAllByLabelText("Minimum expected profit")[0] as HTMLInputElement).value
    ).toBe("5");

    mockedUseConfig.mockReturnValue({
      data: makeConfig({ min_score_bps: 7 }),
      error: null,
      loading: false,
      fetching: false,
      refetch,
    });
    mockedUseMePreferences.mockReturnValue({
      data: staleProfile,
      error: null,
      loading: false,
      fetching: false,
      refetch: vi.fn(),
    });
    rerender(
      <MemoryRouter>
        <SettingsScreenerPanel personalVisibleFields={["min_score_bps"]} />
      </MemoryRouter>
    );

    expect(
      (screen.getAllByLabelText("Minimum expected profit")[0] as HTMLInputElement).value
    ).toBe("7");
  });

  it("saves personal field overrides while preserving the Style-chosen preset base", async () => {
    const mutateAsync = vi.fn().mockResolvedValue({
      selected_preset: "balanced",
      runbook_overrides: { min_score_bps: 11 },
      effective_runbook_values: { min_score_bps: 11 },
      runbook_config_fields: ["min_score_bps"],
      runbook_presets: { balanced: { min_score_bps: 8 } },
      tutorial: {
        welcome_hint_dismissed: false,
        welcome_completed: false,
        onboarding_completed: false,
      },
      updated_at: null,
    });

    mockedUseConfig.mockReturnValue({
      data: makeConfig(),
      error: null,
      loading: false,
      fetching: false,
      refetch,
    });
    mockedUseUpdateConfig.mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);
    mockedUseMePreferences.mockReturnValue({
      data: {
        selected_preset: "balanced",
        runbook_overrides: {},
        effective_runbook_values: { min_score_bps: 8 },
        runbook_config_fields: ["min_score_bps"],
        runbook_presets: { balanced: { min_score_bps: 8 } },
        tutorial: {
          welcome_hint_dismissed: false,
          welcome_completed: false,
          onboarding_completed: false,
        },
        updated_at: null,
      },
      error: null,
      loading: false,
      fetching: false,
      refetch: vi.fn(),
    });
    mockedUseUpdateMePreferences.mockReturnValue({
      mutateAsync,
      mutate: vi.fn(),
      isPending: false,
    } as never);

    renderPanel();

    expect(screen.queryByText(/Load from preset/i)).toBeNull();
    fireEvent.change(screen.getAllByLabelText("Minimum expected profit")[0], {
      target: { value: "11" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save screener" }));

    await waitFor(() => {
      expect(mutateAsync).toHaveBeenCalledWith({
        preset: "balanced",
        runbook_overrides: { min_score_bps: 11 },
      });
    });
  });

  it("disables an active personal profile", async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);

    mockedUseConfig.mockReturnValue({
      data: makeConfig(),
      error: null,
      loading: false,
      fetching: false,
      refetch,
    });
    mockedUseUpdateConfig.mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);
    mockedUseMePreferences.mockReturnValue({
      data: {
        selected_preset: "balanced",
        runbook_overrides: { min_score_bps: 9 },
        effective_runbook_values: { min_score_bps: 9 },
        runbook_config_fields: ["min_score_bps"],
        runbook_presets: { balanced: { min_score_bps: 8 } },
        tutorial: {
          welcome_hint_dismissed: false,
          welcome_completed: false,
          onboarding_completed: false,
        },
        updated_at: null,
      },
      error: null,
      loading: false,
      fetching: false,
      refetch: vi.fn(),
    });
    mockedUseUpdateMePreferences.mockReturnValue({
      mutateAsync,
      mutate: vi.fn(),
      isPending: false,
    } as never);

    renderPanel();

    fireEvent.click(screen.getByRole("button", { name: "Disable profile" }));

    await waitFor(() => {
      expect(mutateAsync).toHaveBeenCalledWith({
        preset: null,
        runbook_overrides: {},
      });
    });
  });

  it("allows clearing an invalid stored profile even when it is inactive", async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);

    mockedUseConfig.mockReturnValue({
      data: makeConfig(),
      error: null,
      loading: false,
      fetching: false,
      refetch,
    });
    mockedUseUpdateConfig.mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);
    mockedUseMePreferences.mockReturnValue({
      data: {
        selected_preset: null,
        runbook_overrides: {},
        effective_runbook_values: { min_score_bps: 5 },
        runbook_config_fields: ["min_score_bps"],
        runbook_presets: { balanced: { min_score_bps: 8 } },
        tutorial: {
          welcome_hint_dismissed: false,
          welcome_completed: false,
          onboarding_completed: false,
        },
        updated_at: null,
        invalid_profile: true,
      },
      error: null,
      loading: false,
      fetching: false,
      refetch: vi.fn(),
    });
    mockedUseUpdateMePreferences.mockReturnValue({
      mutateAsync,
      mutate: vi.fn(),
      isPending: false,
    } as never);

    renderPanel();

    expect(screen.getByText(/invalid · base live defaults/i)).toBeTruthy();
    expect(screen.getByText(/change style under Display & alerts/i)).toBeTruthy();
    expect(screen.getByText(/stored personal profile is invalid/i)).toBeTruthy();
    const disableButton = screen.getByRole("button", { name: "Disable profile" }) as HTMLButtonElement;
    expect(disableButton.disabled).toBe(false);

    fireEvent.click(disableButton);

    await waitFor(() => {
      expect(mutateAsync).toHaveBeenCalledWith({
        preset: null,
        runbook_overrides: {},
      });
    });
  });

  it("shows Reset and Preview only after a field changes", () => {
    mockedUseConfig.mockReturnValue({
      data: makeConfig(),
      error: null,
      loading: false,
      fetching: false,
      refetch,
    });
    mockedUseUpdateConfig.mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);

    renderPanel();

    expect(screen.queryByRole("button", { name: /preview changes/i })).toBeNull();
    expect(screen.queryByRole("button", { name: "Reset" })).toBeNull();

    fireEvent.change(screen.getByLabelText("Minimum expected profit"), {
      target: { value: "9" },
    });

    expect(screen.getByRole("button", { name: /preview changes \(1\)/i })).toBeTruthy();
  });

  it("shows a diff preview with old/new values and plain save mode before saving", () => {
    mockedUseConfig.mockReturnValue({
      data: makeConfig(),
      error: null,
      loading: false,
      fetching: false,
      refetch,
    });
    mockedUseUpdateConfig.mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);

    renderPanel();

    fireEvent.change(screen.getByLabelText("Minimum expected profit"), {
      target: { value: "9" },
    });
    fireEvent.click(screen.getByRole("button", { name: /preview changes/i }));

    expect(screen.getByRole("dialog", { name: /preview config changes/i })).toBeTruthy();
    expect(screen.getByText("5 bps")).toBeTruthy();
    expect(screen.getByText("9 bps")).toBeTruthy();
    expect(screen.getByText(/save mode:/i).textContent).toContain("On — save permanently");
  });

  it("reflects persist: false in the preview and in the submitted payload", async () => {
    const mutateAsync = vi.fn().mockResolvedValue(makeConfig());
    mockedUseConfig.mockReturnValue({
      data: makeConfig(),
      error: null,
      loading: false,
      fetching: false,
      refetch,
    });
    mockedUseUpdateConfig.mockReturnValue({ mutateAsync, isPending: false } as never);

    renderPanel();

    fireEvent.click(screen.getByLabelText(/save permanently to \.env/i));
    fireEvent.change(screen.getByLabelText("Minimum expected profit"), {
      target: { value: "9" },
    });
    fireEvent.click(screen.getByRole("button", { name: /preview changes/i }));

    expect(screen.getByText(/save mode:/i).textContent).toContain("Off — this session only");

    fireEvent.click(screen.getByRole("button", { name: /confirm & save/i }));

    await waitFor(() => {
      expect(mutateAsync).toHaveBeenCalledWith({ persist: false, min_score_bps: 9 });
    });
  });

  it("does not offer shared revert-to-preset controls", () => {
    mockedUseConfig.mockReturnValue({
      data: makeConfig(),
      error: null,
      loading: false,
      fetching: false,
      refetch,
    });
    mockedUseUpdateConfig.mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);

    renderPanel({ hideExperts: false });

    expect(screen.queryByText(/Revert draft to preset/i)).toBeNull();
    expect(screen.queryByRole("button", { name: /^balanced$/i })).toBeNull();
  });

  it("shows a conflict banner when the live config changes after the draft started", () => {
    mockedUseUpdateConfig.mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);
    mockedUseConfig.mockReturnValue({
      data: makeConfig(),
      error: null,
      loading: false,
      fetching: false,
      refetch,
    });

    const { rerender } = renderPanel();

    fireEvent.change(screen.getByLabelText("Minimum expected profit"), {
      target: { value: "9" },
    });

    mockedUseConfig.mockReturnValue({
      data: makeConfig({ min_score_bps: 7 }),
      error: null,
      loading: false,
      fetching: false,
      refetch,
    });
    rerender(
      <MemoryRouter>
        <SettingsScreenerPanel personalVisibleFields={["min_score_bps"]} />
      </MemoryRouter>
    );

    expect(screen.getByRole("alert").textContent).toMatch(
      /live screener settings changed while you were editing/i
    );
  });

  it("resets the draft and clears the conflict banner on Reset", () => {
    mockedUseUpdateConfig.mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);
    mockedUseConfig.mockReturnValue({
      data: makeConfig(),
      error: null,
      loading: false,
      fetching: false,
      refetch,
    });

    const { rerender } = renderPanel();

    fireEvent.change(screen.getByLabelText("Minimum expected profit"), {
      target: { value: "9" },
    });
    mockedUseConfig.mockReturnValue({
      data: makeConfig({ min_score_bps: 7 }),
      error: null,
      loading: false,
      fetching: false,
      refetch,
    });
    rerender(
      <MemoryRouter>
        <SettingsScreenerPanel personalVisibleFields={["min_score_bps"]} />
      </MemoryRouter>
    );
    expect(screen.getByRole("alert")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /^reset$/i }));

    expect(screen.queryByRole("alert")).toBeNull();
    const scoreInput = screen.getByLabelText("Minimum expected profit") as HTMLInputElement;
    expect(scoreInput.value).toBe("7");
  });

  it("renders a switch for a boolean runbook field and submits its toggled value", async () => {
    const mutateAsync = vi.fn().mockResolvedValue(makeConfig());
    mockedUseConfig.mockReturnValue({
      data: makeConfig({
        runbook_config_fields: ["min_score_bps", "require_isolated_margin"],
      }),
      error: null,
      loading: false,
      fetching: false,
      refetch,
    });
    mockedUseUpdateConfig.mockReturnValue({ mutateAsync, isPending: false } as never);

    renderPanel();

    const marginCheckbox = screen.getByLabelText("Use isolated margin only") as HTMLInputElement;
    expect(marginCheckbox.getAttribute("role")).toBe("switch");
    expect(marginCheckbox.checked).toBe(true);

    fireEvent.click(marginCheckbox);
    fireEvent.click(screen.getByRole("button", { name: /preview changes/i }));

    expect(screen.getByText("On")).toBeTruthy();
    expect(screen.getByText("Off")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /confirm & save/i }));

    await waitFor(() => {
      expect(mutateAsync).toHaveBeenCalledWith({
        persist: true,
        require_isolated_margin: false,
      });
    });
  });

  it("shows an invalid-value error and does not open the preview when a numeric field is cleared", () => {
    mockedUseConfig.mockReturnValue({
      data: makeConfig(),
      error: null,
      loading: false,
      fetching: false,
      refetch,
    });
    mockedUseUpdateConfig.mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);

    renderPanel();

    fireEvent.change(screen.getByLabelText("Minimum expected profit"), {
      target: { value: "not-a-number" },
    });
    expect(screen.getByText("Enter a valid number.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /preview changes/i }));

    expect(screen.queryByRole("dialog", { name: /preview config changes/i })).toBeNull();
    expect(
      screen.getByText(/invalid value for: minimum expected profit/i)
    ).toBeTruthy();
  });

  it("blocks the preview and shows a range error next to the field", () => {
    mockedUseConfig.mockReturnValue({
      data: makeConfig(),
      error: null,
      loading: false,
      fetching: false,
      refetch,
    });
    mockedUseUpdateConfig.mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);

    render(<SettingsScreenerPanel hidePersonal snapshotMode="without-fees-venues" />);
    fireEvent.change(screen.getByLabelText("Minimum expected profit"), {
      target: { value: "2000" },
    });

    expect(screen.getByText("Enter at least 0 and at most 1000.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /preview changes/i }));
    expect(screen.queryByRole("dialog", { name: /preview config changes/i })).toBeNull();
  });

  it("saves an edited percentage as a fraction and leaves untouched fractions alone", async () => {
    const mutateAsync = vi.fn().mockResolvedValue(makeConfig());
    mockedUseConfig.mockReturnValue({
      data: makeConfig({
        runbook_config_fields: ["max_position_pct", "max_volume_fraction", "max_entry_adl_level"],
        max_position_pct: 0.2,
        max_volume_fraction: 0.0123456789,
        max_entry_adl_level: 3,
      }),
      error: null,
      loading: false,
      fetching: false,
      refetch,
    });
    mockedUseUpdateConfig.mockReturnValue({ mutateAsync, isPending: false } as never);

    render(<SettingsScreenerPanel hidePersonal snapshotMode="without-fees-venues" />);

    fireEvent.change(screen.getByLabelText("Max share per deal"), { target: { value: "25" } });
    fireEvent.change(screen.getByLabelText("Max auto-deleverage risk"), { target: { value: "4" } });
    fireEvent.click(screen.getByRole("button", { name: /preview changes/i }));
    fireEvent.click(screen.getByRole("button", { name: /confirm & save/i }));

    await waitFor(() => {
      expect(mutateAsync).toHaveBeenCalledWith({
        persist: true,
        max_position_pct: 0.25,
        max_entry_adl_level: 4,
      });
    });
  });

  it("closes the preview and keeps the draft unsaved when Cancel is clicked", () => {
    const mutateAsync = vi.fn();
    mockedUseConfig.mockReturnValue({
      data: makeConfig(),
      error: null,
      loading: false,
      fetching: false,
      refetch,
    });
    mockedUseUpdateConfig.mockReturnValue({ mutateAsync, isPending: false } as never);

    renderPanel();

    fireEvent.change(screen.getByLabelText("Minimum expected profit"), {
      target: { value: "9" },
    });
    fireEvent.click(screen.getByRole("button", { name: /preview changes/i }));
    fireEvent.click(screen.getByRole("button", { name: /^cancel$/i }));

    expect(screen.queryByRole("dialog", { name: /preview config changes/i })).toBeNull();
    expect(mutateAsync).not.toHaveBeenCalled();
    const scoreInput = screen.getByLabelText("Minimum expected profit") as HTMLInputElement;
    expect(scoreInput.value).toBe("9");
  });

  it("shows a local error and keeps the draft when the save request fails", async () => {
    const mutateAsync = vi.fn().mockRejectedValue(new Error("Network error"));
    mockedUseConfig.mockReturnValue({
      data: makeConfig(),
      error: null,
      loading: false,
      fetching: false,
      refetch,
    });
    mockedUseUpdateConfig.mockReturnValue({ mutateAsync, isPending: false } as never);

    renderPanel();

    fireEvent.change(screen.getByLabelText("Minimum expected profit"), {
      target: { value: "9" },
    });
    fireEvent.click(screen.getByRole("button", { name: /preview changes/i }));
    fireEvent.click(screen.getByRole("button", { name: /confirm & save/i }));

    await waitFor(() => {
      expect(screen.getByText(/network error/i)).toBeTruthy();
    });
    const scoreInput = screen.getByLabelText("Minimum expected profit") as HTMLInputElement;
    expect(scoreInput.value).toBe("9");
    expect(screen.getByRole("alert").textContent).toContain("Network error");
  });

  it("re-closes an open preview when the draft changes again after it was opened", () => {
    mockedUseConfig.mockReturnValue({
      data: makeConfig(),
      error: null,
      loading: false,
      fetching: false,
      refetch,
    });
    mockedUseUpdateConfig.mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);

    renderPanel();

    fireEvent.change(screen.getByLabelText("Minimum expected profit"), {
      target: { value: "9" },
    });
    fireEvent.click(screen.getByRole("button", { name: /preview changes/i }));
    expect(screen.getByRole("dialog", { name: /preview config changes/i })).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Minimum expected profit"), {
      target: { value: "11" },
    });

    expect(screen.queryByRole("dialog", { name: /preview config changes/i })).toBeNull();
  });

  it("calls refetch when Refresh is clicked", () => {
    mockedUseConfig.mockReturnValue({
      data: makeConfig(),
      error: null,
      loading: false,
      fetching: false,
      refetch,
    });
    mockedUseUpdateConfig.mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);

    renderPanel();

    fireEvent.click(screen.getByRole("button", { name: /^refresh$/i }));

    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("returns focus to the Preview button when the preview is cancelled", () => {
    mockedUseConfig.mockReturnValue({
      data: makeConfig(),
      error: null,
      loading: false,
      fetching: false,
      refetch,
    });
    mockedUseUpdateConfig.mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);

    renderPanel();

    fireEvent.change(screen.getByLabelText("Minimum expected profit"), {
      target: { value: "9" },
    });
    fireEvent.click(screen.getByRole("button", { name: /preview changes/i }));
    fireEvent.click(screen.getByRole("button", { name: /^cancel$/i }));

    expect(document.activeElement).toBe(screen.getByRole("button", { name: /preview changes/i }));
  });

  it("uses the shared settings groups and keeps technical keys in the help tooltip", () => {
    mockedUseConfig.mockReturnValue({
      data: makeConfig({
        runbook_config_fields: ["min_score_bps", "allow_unknown_margin_mode"],
        allow_unknown_margin_mode: false,
      }),
      error: null,
      loading: false,
      fetching: false,
      refetch,
    });
    mockedUseUpdateConfig.mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);

    renderPanel();

    expect(screen.queryByText(/more filters/i)).toBeNull();
    const readiness = screen.getByText("Deal readiness (1)").closest("details") as HTMLDetailsElement;
    const risk = screen.getByText("Risk & safety (1)").closest("details") as HTMLDetailsElement;
    expect(readiness.open).toBe(true);
    expect(risk.open).toBe(false);

    const scoreInput = screen.getByLabelText("Minimum expected profit");
    expect(scoreInput.getAttribute("aria-describedby")).toBeTruthy();
    expect(screen.queryByText("min_score_bps")).toBeNull();

    fireEvent.click(screen.getByText("Risk & safety (1)"));
    const checkbox = screen.getByRole("switch", { name: "Allow unknown margin mode" });
    expect(checkbox.getAttribute("aria-describedby")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Help: Allow unknown margin mode" }));
    expect(screen.getByRole("tooltip").textContent).toContain("Key: allow_unknown_margin_mode");
  });

  it("keeps the personal-feed-ignored fields on Shared defaults", () => {
    mockedUseConfig.mockReturnValue({
      data: makeConfig({
        runbook_config_fields: ["anti_churn_cooldown_s", "basis_exit_bps"],
        anti_churn_cooldown_s: 3600,
        basis_exit_bps: 3,
      }),
      error: null,
      loading: false,
      fetching: false,
      refetch,
    });
    mockedUseUpdateConfig.mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);

    render(<SettingsScreenerPanel hidePersonal snapshotMode="without-fees-venues" />);

    expect(screen.getByLabelText("Re-entry wait time")).toBeTruthy();
    expect(screen.getByLabelText("Price gap exit target")).toBeTruthy();
  });

  it("announces the reset confirmation politely via role=status", () => {
    mockedUseConfig.mockReturnValue({
      data: makeConfig(),
      error: null,
      loading: false,
      fetching: false,
      refetch,
    });
    mockedUseUpdateConfig.mockReturnValue({ mutateAsync: vi.fn(), isPending: false } as never);

    renderPanel();

    fireEvent.change(screen.getByLabelText("Minimum expected profit"), {
      target: { value: "9" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^reset$/i }));

    expect(screen.getByRole("status").textContent).toBe("Draft reset to live config");
  });


});
