import { useState } from "react";
import { Link } from "react-router-dom";
import pageStyles from "../../pages/OpportunitiesPage/OpportunitiesPage.module.scss";
import styles from "./AutomationPage.module.scss";
import PageHeader from "../../components/PageHeader/PageHeader";
import EmptyState from "../../components/EmptyState/EmptyState";
import FloatingRefreshButton from "../../components/FloatingRefreshButton/FloatingRefreshButton";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useAutomation, useAutomationControl } from "../../hooks/useAutomation";
import { useConfig } from "../../hooks/useConfig";
import AutomationDecisionLogs from "./AutomationDecisionLogs";
import RealMoneyConfirm from "../../components/RealMoneyConfirm/RealMoneyConfirm";
import type { RealMoneyLimit } from "../../components/RealMoneyConfirm/RealMoneyConfirm";
import AutoSummaryCard from "../../components/AutoSummary/AutoSummaryCard";
import { autoSummary } from "../../lib/autoSummary";
import { plainCode } from "../../lib/plainReasons";
import { bpsToPercent, formatUsd } from "../../lib/dealFormat";
import type { AutomationModeItem, AutomationOverviewResponse, ConfigResponse } from "../../api/types";
import CoinLogo from "../../components/CoinLogo/CoinLogo";

const PAUSE_REASON = "Turned off from Auto";

const formatTime = (value: string | null | undefined): string =>
  value ? new Date(value).toLocaleString() : "-";

function postureWarnings(data: AutomationOverviewResponse): string[] {
  const { posture } = data;
  const warnings: string[] = [];
  if (!posture.exec_enabled) {
    warnings.push("Trading is turned off in settings, so the bot cannot open or close deals.");
  }
  if (!posture.gate_passed) {
    warnings.push(
      `A safety check is not passing yet: ${posture.gate_reason ? plainCode(posture.gate_reason).toLowerCase() : "reason unknown"}.`
    );
  }
  if (posture.entries_stopped) {
    warnings.push(
      `New deals are stopped after ${posture.consecutive_rollbacks} failed openings in a row.`
    );
  }
  for (const guardrail of posture.guardrail_entry_blocks ?? []) {
    warnings.push(`Safety rule "${plainCode(guardrail)}" stops new deals.`);
  }
  return warnings;
}

function moneyLimits(config: ConfigResponse | null): RealMoneyLimit[] {
  if (!config) {
    return [
      { label: "Deal size", value: "—" },
      { label: "Correlated deals cap", value: "—" },
      { label: "Minimum income", value: "—" },
    ];
  }
  return [
    { label: "Deal size", value: formatUsd(config.default_order_size_usd) },
    {
      label: "Correlated deals cap",
      value: config.max_correlated_positions > 0 ? String(config.max_correlated_positions) : "No cap",
    },
    { label: "Minimum income", value: bpsToPercent(config.min_score_bps) },
  ];
}

function modeBlockers(data: AutomationOverviewResponse): string[] {
  const raw = [...(data.entry.blockers ?? []), ...(data.exit.blockers ?? [])];
  return Array.from(new Set(raw.map(plainCode).filter((text) => text.length > 0)));
}

function modeCanRun(mode: AutomationModeItem): boolean {
  return mode.enabled && mode.state !== "disabled" && !mode.paused;
}

type Sheet = "arm" | "real" | null;
type ModeNote = "stay-test" | "stay-live" | null;

const AutomationPage = () => {
  usePageTitle("Auto-trading");
  const { data, error, loading, fetching, refetch } = useAutomation();
  const { data: config } = useConfig();
  const control = useAutomationControl();
  const [sheet, setSheet] = useState<Sheet>(null);
  const [realMoneyOk, setRealMoneyOk] = useState(false);
  const [modeNote, setModeNote] = useState<ModeNote>(null);

  const warnings = data ? Array.from(new Set([...postureWarnings(data), ...modeBlockers(data)])) : [];
  const limits = moneyLimits(config);
  const testMode = data ? data.posture.exec_dry_run : true;
  // Switch is ON whenever either capability is active so operators can always pause live activity.
  const anyRunning = data ? modeCanRun(data.entry) || modeCanRun(data.exit) : false;
  const anyEnabled = data
    ? (data.entry.enabled && data.entry.state !== "disabled") ||
      (data.exit.enabled && data.exit.state !== "disabled")
    : false;
  const canArm = anyEnabled && warnings.length === 0;
  const heldBack =
    warnings.length > 0 ||
    (data !== null && !anyRunning && !canArm) ||
    (data !== null && (data.entry.state === "blocked" || data.exit.state === "blocked"));

  const closeSheet = () => {
    setSheet(null);
    setRealMoneyOk(false);
  };

  const handleSwitch = () => {
    if (!data || control.isPending) return;
    if (anyRunning) {
      control.mutate({ target: "all", action: "pause", reason: PAUSE_REASON });
      return;
    }
    if (!canArm) return;
    if (!data.posture.exec_dry_run) {
      setModeNote(null);
      setRealMoneyOk(false);
      setSheet("arm");
      return;
    }
    control.mutate({ target: "all", action: "resume", reason: "" });
  };

  const chooseTestMode = () => {
    closeSheet();
    if (!testMode) {
      setModeNote("stay-live");
      return;
    }
    setModeNote(null);
  };

  const chooseRealMoney = () => {
    if (!testMode) return;
    setModeNote(null);
    setRealMoneyOk(false);
    setSheet("real");
  };

  const confirmRealMoney = () => {
    if (sheet === "arm") {
      control.mutate({ target: "all", action: "resume", reason: "" });
      closeSheet();
      return;
    }
    closeSheet();
    setModeNote("stay-test");
  };

  return (
    <div className={pageStyles.page}>
      <PageHeader
        title="Auto-trading"
        subtitle="Let the bot open and close deals for you, and pause it any time"
      />

      {error && (
        <div className={pageStyles.errorBox} role="alert">
          Could not load auto-trading: {error}
        </div>
      )}
      {control.error && (
        <div className={pageStyles.errorBox} role="alert">
          Pause / resume failed: {control.error.message}
        </div>
      )}
      {loading && !data && <div role="status">Loading auto-trading…</div>}
      {!loading && !data && !error && (
        <EmptyState
          title="No auto-trading data yet"
          description="The server has not answered yet. Try refreshing in a moment."
        />
      )}

      {data && (
        <>
          <AutoSummaryCard summary={autoSummary(data)} />

          <label className={styles.switchRow}>
            <input
              type="checkbox"
              role="switch"
              checked={anyRunning}
              disabled={control.isPending || (!anyRunning && !canArm)}
              onChange={handleSwitch}
            />
            Enter and exit deals automatically
          </label>

          <div className={styles.modeChoice} role="group" aria-label="Test or real money">
            <button
              type="button"
              className={testMode ? styles.modeOn : styles.button}
              aria-pressed={testMode}
              onClick={chooseTestMode}
            >
              Test
            </button>
            <button
              type="button"
              className={!testMode ? styles.modeOn : styles.button}
              aria-pressed={!testMode}
              onClick={chooseRealMoney}
            >
              Real money
            </button>
          </div>

          <Link className={styles.styleLink} to="/settings/display-alerts#style">
            Style
          </Link>

          <div role="group" aria-label="Limits">
            <dl className={styles.limits}>
              {limits.map((limit) => (
                <div key={limit.label}>
                  <dt>{limit.label}</dt>
                  <dd>{limit.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          {modeNote === "stay-test" && (
            <p role="status">
              Staying in test mode. This screen cannot turn real money on.
            </p>
          )}
          {modeNote === "stay-live" && (
            <p role="status">
              Still in real money mode. This screen cannot switch back to test mode; turn the switch
              off above to pause auto-trading.
            </p>
          )}

          {heldBack && (
            <div className={styles.banner} role="alert">
              {warnings.length > 0
                ? warnings.join(" ")
                : "Can't turn on: auto-trading is turned off in settings."}{" "}
              <Link className={styles.holdLink} to="/status">
                Health
              </Link>
            </div>
          )}

          <details className={styles.logs}>
            <summary>Entry and exit decision logs</summary>

            <h2 className={pageStyles.sectionTitle}>Recent automated entries</h2>
            {(data.recent_entries ?? []).length === 0 ? (
              <div>No automated entries yet.</div>
            ) : (
              <ul>
                {(data.recent_entries ?? []).map((item) => (
                  <li key={`${item.evaluated_at}-${item.symbol}`}>
                    {formatTime(item.evaluated_at)} <CoinLogo symbol={item.symbol} />
                    {item.symbol} {item.long_exchange}/
                    {item.short_exchange}, expected edge {(item.score_bps / 100).toFixed(2)}% →{" "}
                    {item.outcome ? plainCode(item.outcome) : "Pending"}
                  </li>
                ))}
              </ul>
            )}

            <h2 className={pageStyles.sectionTitle}>Recent automated exits</h2>
            {(data.recent_exits ?? []).length === 0 ? (
              <div>No automated exits yet.</div>
            ) : (
              <ul>
                {(data.recent_exits ?? []).map((item) => (
                  <li key={`${item.evaluated_at}-${item.attempt_id}`}>
                    {formatTime(item.evaluated_at)} <CoinLogo symbol={item.symbol} />
                    {item.symbol}, reason:{" "}
                    {item.trigger ? plainCode(item.trigger) : "-"} →{" "}
                    {item.outcome ? plainCode(item.outcome) : "Pending"}
                  </li>
                ))}
              </ul>
            )}

            <h2 className={pageStyles.sectionTitle}>Control log</h2>
            {(data.control_log ?? []).length === 0 ? (
              <div>No operator actions yet.</div>
            ) : (
              <ul>
                {(data.control_log ?? []).map((event) => (
                  <li key={`${event.at}-${event.kind}-${event.action}`}>
                    {formatTime(event.at)} {event.actor} {event.action}d auto-{event.kind}
                    {event.reason ? `: ${event.reason}` : ""}
                    {event.changed ? "" : " (no change)"}
                  </li>
                ))}
              </ul>
            )}

            <AutomationDecisionLogs />
          </details>

          {sheet && (
            <RealMoneyConfirm
              action={sheet === "arm" ? "let the bot open deals" : "switch auto to real money"}
              checked={realMoneyOk}
              onChange={setRealMoneyOk}
              limits={limits}
              onUseRealMoney={confirmRealMoney}
              onStayInTestMode={closeSheet}
              pending={control.isPending}
            />
          )}
        </>
      )}

      <FloatingRefreshButton
        fetching={fetching}
        onClick={() => void refetch()}
        label="Refresh automation"
      />
    </div>
  );
};

export default AutomationPage;
