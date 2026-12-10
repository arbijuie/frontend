import styles from "../../pages/OpportunitiesPage/OpportunitiesPage.module.scss";
import { useRef } from "react";
import { Link } from "react-router-dom";
import { useStatus } from "../../hooks/useStatus";
import StatusStatCards from "../../components/StatusStatCards/StatusStatCards";
import StatusDetailsList from "../../components/StatusDetailsList/StatusDetailsList";
import ExchangeHealthList from "../../components/ExchangeHealthList/ExchangeHealthList";
import FloatingRefreshButton from "../../components/FloatingRefreshButton/FloatingRefreshButton";
import RuntimeKnobsCard from "../../components/RuntimeKnobsCard/RuntimeKnobsCard";
import PipelineDiagnosticsHint from "../../components/PipelineDiagnosticsHint/PipelineDiagnosticsHint";
import DeepPipelineDiagnostics from "../../components/DeepPipelineDiagnostics/DeepPipelineDiagnostics";
import WsFeedReliabilityList from "../../components/WsFeedReliabilityList/WsFeedReliabilityList";
import RecoveryHealthCard from "../../components/RecoveryHealthCard/RecoveryHealthCard";
import HealthLight from "../../components/HealthLight/HealthLight";
import { healthSummary } from "../../lib/healthSummary";
import { tradingOpenGate } from "../../lib/tradingOpenGate";
import { useNow } from "../../hooks/useNow";
import { useTransientFlag } from "../../hooks/useTransientFlag";
import { getLiveUptimeSeconds } from "../../lib/format";
import { useConfig } from "../../hooks/useConfig";
import { POLL_INTERVAL_MS } from "../../api/config";
import { usePageTitle } from "../../hooks/usePageTitle";
import WsTransportHealthCard from "../../components/WsTransportHealthCard/WsTransportHealthCard";
import StopTradingCard from "../../components/StopTradingCard/StopTradingCard";
import pageStyles from "./StatusPage.module.scss";
import { traderTodos } from "./traderTodos";

const StatusPage = () => {
  usePageTitle("Health");
  const { data, error, loading, fetching, refetch, fetchedAt } = useStatus();
  const { data: config } = useConfig({
    staleTime: 0,
    refetchInterval: POLL_INTERVAL_MS,
  });
  const now = useNow();
  const liveUptimeSeconds = data ? getLiveUptimeSeconds(data.uptime_s, fetchedAt, now) : undefined;

  const { flag: justChecked, trigger: showJustChecked } = useTransientFlag();
  const prevUpdatedAt = useRef<string | null>(null);

  const handleRefresh = async () => {
    prevUpdatedAt.current = data?.last_updated_at ?? null;
    const result = await refetch();
    const newUpdatedAt = result.data?.last_updated_at ?? null;
    if (newUpdatedAt && newUpdatedAt === prevUpdatedAt.current) {
      showJustChecked();
    }
  };

  const summary = data ? healthSummary(data, now.getTime()) : null;
  const openGate = tradingOpenGate({
    status: data ?? null,
    execEnabled: config?.exec_enabled ?? null,
    statusLoading: loading && data == null,
  });
  const missingFeeData =
    (data?.screener_drop_counters?.missing_real_fee ?? 0) > 0 ||
    (data?.screener_reason_code_counts?.real_fee_unavailable ?? 0) > 0;
  const todos = traderTodos(summary, openGate, missingFeeData);

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Health</h1>
          <div className={styles.liveRow}>
            <span className={styles.liveDot} aria-hidden="true" />
            live
            {data?.last_updated_at && (
              <span> · updated {new Date(data.last_updated_at).toLocaleTimeString()}</span>
            )}
          </div>
        </div>
      </div>

      {summary && <HealthLight summary={summary} />}

      {todos.length > 0 && (
        <>
          <h2 className={styles.sectionTitle}>To do</h2>
          <ul aria-label="To do">
            {todos.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </>
      )}

      {data && (
        <>
          <h2 className={styles.sectionTitle}>Exchange Health</h2>
          <ExchangeHealthList
            exchangeStatus={data.exchange_last_ok}
            activeExchanges={data.active_exchanges}
          />
        </>
      )}

      <Link to="/positions" className={pageStyles.openDeals}>
        My open deals
      </Link>

      <div className={styles.hint} role="status">
        {justChecked ? "Already up to date" : ""}
      </div>

      {error && (
        <div className={styles.errorBox} role="alert">
          Error: {error}
        </div>
      )}
      {loading && !data && <div role="status">Loading health…</div>}

      <details className={styles.systemSection}>
        <summary className={styles.systemSummary}>For experts</summary>
        <div className={styles.systemContent}>
          {config && <RuntimeKnobsCard config={config} />}

          {data && <PipelineDiagnosticsHint status={data} />}

          <h2 className={styles.sectionTitle}>Stop-Trading Latch</h2>
          <StopTradingCard />

          <h2 className={styles.sectionTitle}>Live Transport</h2>
          <WsTransportHealthCard />

          {data && (
            <>
              <StatusStatCards status={data} liveUptimeSeconds={liveUptimeSeconds} />
              <h2 className={styles.sectionTitle}>Details</h2>
              <StatusDetailsList status={data} />
              <h2 className={styles.sectionTitle}>Pipeline Diagnostics</h2>
              <DeepPipelineDiagnostics status={data} />
              <h2 className={styles.sectionTitle}>Market Data Sources</h2>
              <WsFeedReliabilityList status={data} />
              <h2 className={styles.sectionTitle}>Recovery Health</h2>
              <RecoveryHealthCard status={data} />
            </>
          )}
        </div>
      </details>

      <FloatingRefreshButton fetching={fetching} onClick={handleRefresh} label="Refresh health" />
    </div>
  );
};

export default StatusPage;
