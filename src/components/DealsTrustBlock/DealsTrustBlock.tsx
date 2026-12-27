import { useId } from "react";
import styles from "./DealsTrustBlock.module.scss";
import HealthLight from "../HealthLight/HealthLight";
import ExchangeHealthList from "../ExchangeHealthList/ExchangeHealthList";
import { healthSummary } from "../../lib/healthSummary";
import { traderTodos } from "../../pages/StatusPage/traderTodos";
import { tradingOpenGate } from "../../lib/tradingOpenGate";
import { topPlainReason } from "../../lib/dealsSummary";
import type { OpportunityItem, StatusResponse } from "../../api/types";
import { STALE_WARNING_MS } from "../../lib/healthSummary";

interface DealsTrustBlockProps {
  status: StatusResponse | null | undefined;
  execEnabled: boolean | null;
  statusLoading: boolean;
  now: Date;
  deals: readonly OpportunityItem[];
  readyCount: number;
  updatedAt: string | null;
}

function venueSilent(status: StatusResponse): string[] {
  const watched = status.active_exchanges?.length
    ? status.active_exchanges
    : Object.keys(status.exchange_last_ok ?? {});
  return watched.filter((name) => status.exchange_last_ok?.[name] !== true);
}

function freshnessLine(updatedAt: string | null, now: Date): string {
  if (!updatedAt) return "The list has not updated yet.";
  const ageMs = now.getTime() - new Date(updatedAt).getTime();
  if (!Number.isFinite(ageMs) || ageMs < 0) return "The list just updated.";
  if (ageMs <= STALE_WARNING_MS) return "The list is fresh.";
  const minutes = Math.max(1, Math.round(ageMs / 60_000));
  return `The list was last updated ${minutes} min ago.`;
}

export default function DealsTrustBlock({
  status,
  execEnabled,
  statusLoading,
  now,
  deals,
  readyCount,
  updatedAt,
}: DealsTrustBlockProps) {
  const headingId = useId();
  if (!status) {
    return (
      <section id="trust" className={styles.block} aria-labelledby={headingId}>
        <h2 id={headingId} className={styles.title}>
          Can I trust this list?
        </h2>
        <p className={styles.line} role="status">
          {statusLoading ? "Checking exchanges and prices…" : "Trust data is not available yet."}
        </p>
      </section>
    );
  }

  const summary = healthSummary(status, now.getTime());
  const openGate = tradingOpenGate({
    status,
    execEnabled,
    statusLoading,
  });
  const asterMissing = deals.some((item) => {
    const venues = (item.legs ?? []).map((leg) => leg.venue);
    const codes = (item.reasons ?? []).map((reason) => reason.code as string);
    return (
      venues.includes("aster") &&
      (codes.includes("real_fee_unavailable") || codes.includes("venue_fee_source_not_integrated"))
    );
  });
  const missingFeeData =
    (status.screener_drop_counters?.missing_real_fee ?? 0) > 0 ||
    (status.screener_reason_code_counts?.real_fee_unavailable ?? 0) > 0 ||
    deals.some((item) =>
      (item.reasons ?? []).some(
        (reason) =>
          reason.code === "real_fee_unavailable" ||
          (reason.code as string) === "venue_fee_source_not_integrated"
      )
    );
  const todos = traderTodos(summary, openGate, missingFeeData && !asterMissing);
  const silent = venueSilent(status);
  const why =
    readyCount === 0
      ? topPlainReason(deals) ?? "Nothing is ready to open yet."
      : null;

  return (
    <section id="trust" className={styles.block} aria-labelledby={headingId}>
      <h2 id={headingId} className={styles.title}>
        Can I trust this list?
      </h2>
      <HealthLight summary={summary} />
      <p className={styles.line}>{freshnessLine(updatedAt ?? status.last_updated_at ?? null, now)}</p>
      {silent.length > 0 ? (
        <p className={styles.problem} role="status">
          Silent right now: {silent.map((name) => name.charAt(0).toUpperCase() + name.slice(1)).join(", ")}.
        </p>
      ) : (
        <p className={styles.line}>Every listed exchange is answering.</p>
      )}
      {why && (
        <p className={styles.problem} role="status">
          Why nothing is Ready: {why.endsWith(".") ? why : `${why}.`}
        </p>
      )}
      {asterMissing && (
        <p className={styles.fee} role="status">
          Aster fee data is missing. The Aster wallet deposit is still waiting.
        </p>
      )}
      {missingFeeData && !asterMissing && (
        <p className={styles.fee} role="status">
          Fee data is missing on some deals, so they stay On watch.
        </p>
      )}
      {todos.length > 0 && (
        <ul className={styles.todos} aria-label="Current problems">
          {todos.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
      <h3 className={styles.venuesTitle}>Exchanges</h3>
      <ExchangeHealthList
        exchangeStatus={status.exchange_last_ok}
        activeExchanges={status.active_exchanges}
      />
    </section>
  );
}
