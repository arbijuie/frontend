import { useState } from "react";
import type { ConfigResponse } from "../../api/types";
import { fieldLabel } from "../../lib/settingsLabels";
import ConfigSection from "../ConfigSection/ConfigSection";
import ConfigRow from "../ConfigRow/ConfigRow";

/** Which live-snapshot blocks to render (Settings → More split). */
export type ConfigAccordionMode = "full" | "fees-venues" | "without-fees-venues";

interface ConfigAccordionProps {
  config: ConfigResponse;
  /** Default `full`. Use `fees-venues` for group 6; `without-fees-venues` for Shared defaults. */
  mode?: ConfigAccordionMode;
}

const ConfigAccordion = ({ config, mode = "full" }: ConfigAccordionProps) => {
  const showFeesVenues = mode === "full" || mode === "fees-venues";
  const showOther = mode === "full" || mode === "without-fees-venues";
  const defaultOpen = mode === "fees-venues" ? "Fees" : "Deal Filters";
  const [openSections, setOpenSections] = useState<Set<string>>(new Set([defaultOpen]));

  const toggleSection = (name: string) => {
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(name)) {
        next.delete(name);
      } else {
        next.add(name);
      }
      return next;
    });
  };

  return (
    <div>
      {showOther && (
        <>
          <ConfigSection
            title="Deal Filters"
            isOpen={openSections.has("Deal Filters")}
            onToggle={() => toggleSection("Deal Filters")}
          >
            <ConfigRow label={fieldLabel("min_score_bps")} value={config.min_score_bps} unit="bps" />
            <ConfigRow label={fieldLabel("min_volume_24h")} value={config.min_volume_24h} prefix="$" />
            <ConfigRow
              label={fieldLabel("min_open_interest")}
              value={config.min_open_interest}
              prefix="$"
            />
            <ConfigRow
              label={fieldLabel("min_persistence_hours")}
              value={config.min_persistence_hours}
              unit="h"
            />
          </ConfigSection>

          <ConfigSection
            title="Switch Cooldown (Anti-Churn)"
            isOpen={openSections.has("Switch Cooldown (Anti-Churn)")}
            onToggle={() => toggleSection("Switch Cooldown (Anti-Churn)")}
          >
            <ConfigRow
              label={fieldLabel("anti_churn_cooldown_s")}
              value={config.anti_churn_cooldown_s}
              unit="s"
            />
            <ConfigRow
              label={fieldLabel("anti_churn_score_multiplier")}
              value={config.anti_churn_score_multiplier}
              unit="×"
            />
          </ConfigSection>
        </>
      )}

      {showFeesVenues && (
        <>
          <ConfigSection
            title="Fees"
            isOpen={openSections.has("Fees")}
            onToggle={() => toggleSection("Fees")}
          >
            <ConfigRow
              label="Hyperliquid wallet (fee lookup)"
              value={
                config.hl_wallet_configured
                  ? config.hl_wallet_address || "configured"
                  : "Not set — real HL fees stay unavailable"
              }
            />
            <ConfigRow
              label="Hyperliquid taker fee (per side)"
              value={config.hl_taker_fee_per_side}
              unit="%"
            />
            <ConfigRow
              label="Hyperliquid maker fee (per side)"
              value={config.hl_maker_fee_per_side}
              unit="%"
            />
            <ConfigRow
              label="Lighter taker fee (fallback, per side)"
              value={config.lighter_taker_fee_per_side}
              unit="%"
            />
            <ConfigRow
              label="Lighter maker fee (per side)"
              value={config.lighter_maker_fee_per_side}
              unit="%"
            />
          </ConfigSection>

          <ConfigSection
            title="Active Exchanges"
            isOpen={openSections.has("Active Exchanges")}
            onToggle={() => toggleSection("Active Exchanges")}
          >
            <ConfigRow
              label="Exchanges paired for deals"
              value={config.screener_active_venues || "all supported exchanges"}
            />
            <ConfigRow label="Hyperliquid live book coins" value={config.hl_ws_book_max_coins} />
            <ConfigRow
              label="Hyperliquid book parallel requests"
              value={config.screener_hl_book_concurrency}
            />
            <ConfigRow
              label="Order book fetch budget"
              value={config.screener_book_fetch_budget_s}
              unit="s"
            />
            <ConfigRow
              label="Active exchanges"
              value={(config.active_exchanges ?? []).join(", ") || "—"}
            />
          </ConfigSection>
        </>
      )}

      {showOther && (
        <>
          <ConfigSection
            title="Scoring & Risk Limits"
            isOpen={openSections.has("Scoring & Risk Limits")}
            onToggle={() => toggleSection("Scoring & Risk Limits")}
          >
            <ConfigRow
              label={fieldLabel("expected_hold_hours")}
              value={config.expected_hold_hours}
              unit="h"
            />
            <ConfigRow label={fieldLabel("basis_weight")} value={config.basis_weight} />
            <ConfigRow
              label={fieldLabel("basis_bonus_cap_bps")}
              value={config.basis_bonus_cap_bps}
              unit="bps"
            />
            <ConfigRow
              label={fieldLabel("basis_divergence_threshold_bps")}
              value={config.basis_divergence_threshold_bps}
              unit="bps"
            />
            <ConfigRow
              label={fieldLabel("max_basis_divergence_hours")}
              value={config.max_basis_divergence_hours}
              unit="h"
            />
            <ConfigRow
              label={fieldLabel("basis_expansion_penalty_bps_per_hour")}
              value={config.basis_expansion_penalty_bps_per_hour}
              unit="bps/h"
            />
            <ConfigRow
              label={fieldLabel("hold_window_instability_scale")}
              value={config.hold_window_instability_scale}
            />
            <ConfigRow label="Liquidity weight" value={config.liquidity_weight} />
            <ConfigRow
              label="Timing penalty"
              value={config.timing_penalty_bps_per_hour}
              unit="bps/h"
            />
            <ConfigRow
              label="Max payout timing gap"
              value={config.max_funding_timing_asymmetry_hours}
              unit="h"
            />
            <ConfigRow label="Max price gap" value={config.max_basis_bps} unit="bps" />
            <ConfigRow
              label="Max price gap move per tick"
              value={config.max_basis_trend_bps_per_tick}
              unit="bps/tick"
            />
            <ConfigRow
              label={fieldLabel("max_reasonable_apr")}
              value={config.max_reasonable_apr}
              unit="%"
            />
            <ConfigRow
              label={fieldLabel("max_entry_adl_level")}
              value={config.max_entry_adl_level}
              unit="/5"
            />
            <ConfigRow
              label={fieldLabel("require_isolated_margin")}
              value={config.require_isolated_margin}
            />
            <ConfigRow
              label={fieldLabel("allow_unknown_margin_mode")}
              value={config.allow_unknown_margin_mode}
            />
            <ConfigRow
              label={fieldLabel("correlation_threshold")}
              value={config.correlation_threshold}
            />
            <ConfigRow
              label={fieldLabel("max_correlated_positions")}
              value={config.max_correlated_positions}
            />
            <ConfigRow
              label="Correlation lookback window"
              value={config.correlation_window_hours}
              unit="h"
            />
            <ConfigRow label="Correlation bucket size" value={config.correlation_bucket_s} unit="s" />
            <ConfigRow label="Correlation minimum samples" value={config.correlation_min_samples} />
          </ConfigSection>

          <ConfigSection
            title="Order Sizing & Refresh"
            isOpen={openSections.has("Order Sizing & Refresh")}
            onToggle={() => toggleSection("Order Sizing & Refresh")}
          >
            <ConfigRow
              label={fieldLabel("default_order_size_usd")}
              value={config.default_order_size_usd}
              prefix="$"
            />
            <ConfigRow
              label={fieldLabel("max_entry_slippage_bps")}
              value={config.max_entry_slippage_bps}
              unit="bps"
            />
            <ConfigRow label="Minimum order book depth tier" value={config.min_depth_quality} />
            <ConfigRow label={fieldLabel("portfolio_usd")} value={config.portfolio_usd} prefix="$" />
            <ConfigRow label={fieldLabel("max_position_pct")} value={config.max_position_pct} />
            <ConfigRow label={fieldLabel("max_volume_fraction")} value={config.max_volume_fraction} />
            <ConfigRow label="Scan interval" value={config.loop_interval_s} unit="s" />
            <ConfigRow label={fieldLabel("stale_data_s")} value={config.stale_data_s} unit="s" />
          </ConfigSection>

          <ConfigSection
            title="Trading Safety Limits"
            isOpen={openSections.has("Trading Safety Limits")}
            onToggle={() => toggleSection("Trading Safety Limits")}
          >
            {/* Active exchanges list lives on Fees & venues (group 6). */}
            <ConfigRow label="Trading enabled" value={config.exec_enabled} />
            <ConfigRow label="Test mode (no real money)" value={config.exec_dry_run} />
            <ConfigRow label="Second-leg retry attempts" value={config.exec_leg_retry_attempts} />
            <ConfigRow
              label="Second-leg retry delay"
              value={config.exec_leg_retry_interval_s}
              unit="s"
            />
            <ConfigRow
              label="Pause after failed rollbacks"
              value={config.exec_stop_on_consecutive_rollbacks}
            />
            <ConfigRow
              label="Pause after exchange errors"
              value={config.exec_stop_on_api_errors_per_window}
            />
            <ConfigRow
              label="Error counting window"
              value={config.exec_api_error_window_s}
              unit="s"
            />
            <ConfigRow
              label="Pause on median slippage"
              value={config.exec_stop_on_median_slippage_bps}
              unit="bps"
            />
            <ConfigRow label="Slippage sample count" value={config.exec_slippage_sample_size} />
            <ConfigRow
              label="Pause on stale feed"
              value={config.exec_stop_on_stale_data_s}
              unit="s"
            />
            <ConfigRow label="Low margin warning" value={config.exec_margin_alert_pct} unit="%" />
            <ConfigRow
              label="Emergency close margin"
              value={config.exec_margin_force_close_pct}
              unit="%"
            />
            <ConfigRow label="ADL warning level" value={config.exec_adl_warn_quantile} />
            <ConfigRow label="ADL critical level" value={config.exec_adl_critical_quantile} />
            <ConfigRow
              label="Recovery wait time"
              value={config.exec_recovery_cooldown_s}
              unit="s"
            />
            <ConfigRow
              label="Require manual confirmation to resume"
              value={config.exec_recovery_require_manual_ack}
            />
          </ConfigSection>
        </>
      )}
    </div>
  );
};

export default ConfigAccordion;
