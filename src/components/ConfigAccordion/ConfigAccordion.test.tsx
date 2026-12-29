import { fireEvent, render, screen } from "@testing-library/react";

import ConfigAccordion from "./ConfigAccordion";
import { FIELD_LABELS } from "../../lib/settingsLabels";
import {
  type ConfigResponse,
  TEST_HYPERLIQUID_TAKER_FEE,
  TEST_LIGHTER_TAKER_FEE,
  TEST_TAKER_FEE_BY_EXCHANGE,
} from "../../api/types";

function makeConfig(): ConfigResponse {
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
    screener_active_venues: "hyperliquid,lighter",
    hl_wallet_address: "",
    hl_wallet_configured: false,
    screener_book_fetch_budget_s: 25,
    hl_ws_book_max_coins: 120,
    screener_hl_book_concurrency: 16,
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
  } as unknown as ConfigResponse;
}

describe("ConfigAccordion", () => {
  it("shows only the 26 read-only runtime values on Shared defaults", () => {
    render(<ConfigAccordion config={makeConfig()} mode="without-fees-venues" />);

    fireEvent.click(screen.getByRole("button", { name: /order sizing & refresh/i }));
    fireEvent.click(screen.getByRole("button", { name: /trading safety limits/i }));

    const regions = screen.getAllByRole("region");
    expect(regions.map((region) => region.getAttribute("aria-label"))).toEqual([
      "Scoring & Risk Limits",
      "Order Sizing & Refresh",
      "Trading Safety Limits",
    ]);
    expect(regions.reduce((sum, region) => sum + region.childElementCount, 0)).toBe(26);
    expect(screen.getByText("Correlation lookback window")).toBeTruthy();
    for (const label of Object.values(FIELD_LABELS)) {
      expect(screen.queryByText(label)).toBeNull();
    }
  });

  it("shows canonical fee fields and hides legacy alias labels", () => {
    render(<ConfigAccordion config={makeConfig()} />);

    fireEvent.click(screen.getByRole("button", { name: /fees/i }));

    expect(screen.getByText(/hyperliquid taker fee Settings seed/i)).toBeTruthy();
    expect(screen.getByText(/lighter taker fee Settings seed/i)).toBeTruthy();
    expect(screen.queryByText(/hyperliquid maker fee/i)).toBeNull();
    expect(screen.queryByText(/lighter maker fee/i)).toBeNull();

    expect(screen.queryByText(/legacy hyperliquid fee/i)).toBeNull();
    expect(screen.queryByText(/legacy lighter fee/i)).toBeNull();
  });

  it("renders boolean settings as On/Off pills under Trading Safety Limits", () => {
    render(<ConfigAccordion config={makeConfig()} />);

    fireEvent.click(screen.getByRole("button", { name: /trading safety limits/i }));

    expect(screen.getByText("Trading enabled")).toBeTruthy();
    expect(screen.getByText("Test mode (no real money)")).toBeTruthy();
    expect(screen.getAllByText("On").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Off").length).toBeGreaterThan(0);
  });
});
