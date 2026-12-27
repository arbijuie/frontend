import styles from "./OpportunitiesPage.module.scss";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import type { OpportunityItem } from "../../api/types";
import ExecutionSheet from "../../components/ExecutionSheet/ExecutionSheet";
import { useOpportunities } from "../../hooks/useOpportunities";
import { useOpportunitiesUrlState } from "../../hooks/useOpportunitiesUrlState";
import { OPPORTUNITY_STRATEGY_LABEL, OPPORTUNITY_STRATEGY_TYPES } from "../../api/opportunities";
import { useStatus } from "../../hooks/useStatus";
import { useConfig } from "../../hooks/useConfig";
import { useMePreferences } from "../../hooks/useMePreferences";
import { useUpdateMePreferences } from "../../hooks/useUpdateMePreferences";
import {
  useTelegramSubscription,
  useUpdateTelegramSubscription,
} from "../../hooks/useTelegramSubscription";
import OpportunitiesList, {
  OpportunityFilters,
} from "../../components/OpportunitiesList/OpportunitiesList";
import StatsGrid from "../../components/StatsGrid/StatsGrid";
import OpportunityCardSkeleton from "../../components/OpportunityCardSkeleton/OpportunityCardSkeleton";
import EmptyState from "../../components/EmptyState/EmptyState";
import FloatingRefreshButton from "../../components/FloatingRefreshButton/FloatingRefreshButton";
import { useNow } from "../../hooks/useNow";
import { useTransientFlag } from "../../hooks/useTransientFlag";
import { POLL_INTERVAL_MS } from "../../api/config";
import { hasTelegramWebAppContext } from "../../api/telegram-session";
import WelcomeHint from "../../components/WelcomeHint/WelcomeHint";
import { emptyDealsCopy } from "../../lib/dealsSummary";
import { filterHiddenDeals } from "../../lib/hiddenDeals";
import { tradingOpenGate } from "../../lib/tradingOpenGate";
import { usePageTitle } from "../../hooks/usePageTitle";
import type { StrategyFilter } from "../../lib/opportunitiesUrlState";
import {
  blockedCombinedDeals,
  combineDeals,
  dangerPriceCombinedDeals,
  traderCombinedDeals,
} from "../../lib/combinedDeals";
import DealsTrustBlock from "../../components/DealsTrustBlock/DealsTrustBlock";
import DealsHealthExperts from "../../components/DealsHealthExperts/DealsHealthExperts";
import OpportunityCard from "../../components/OpportunityCard/OpportunityCard";

export default function OpportunitiesPage() {
  usePageTitle("Deals");
  const location = useLocation();
  const [selectedOpportunity, setSelectedOpportunity] = useState<OpportunityItem | null>(null);
  const {
    sortKey,
    setSortKey,
    statusFilter,
    setStatusFilter,
    strategyFilter,
    setStrategyFilter,
    search,
    setSearch,
    isDefault,
    resetToDefaults,
  } = useOpportunitiesUrlState();
  const [expertsOpen, setExpertsOpen] = useState(false);
  const [blockedExpertsDismissed, setBlockedExpertsDismissed] = useState(false);
  const [seenStatusFilter, setSeenStatusFilter] = useState(statusFilter);
  if (statusFilter !== seenStatusFilter) {
    setSeenStatusFilter(statusFilter);
    if (statusFilter !== "blocked") setBlockedExpertsDismissed(false);
  }
  const expertsVisible =
    expertsOpen || (statusFilter === "blocked" && !blockedExpertsDismissed);
  const [searchDraft, setSearchDraft] = useState<string | null>(null);
  const activeSearch = searchDraft ?? search;

  const usesLiveTransport = strategyFilter === "all";
  const strategyTypes = strategyFilter === "all" ? undefined : [strategyFilter];
  const {
    data,
    error,
    loading,
    fetching,
    refetch,
    transportState,
    reconnectAttempt,
    authRetryAttempt,
    authStatus,
    authRetryAfterSeconds,
    authDetail,
    transportDetail,
    retryConnection,
    personalized,
  } = useOpportunities({ strategyTypes });
  const usesWsTransport = usesLiveTransport && !personalized;
  const { data: status, loading: statusLoading, fetchedAt } = useStatus();
  const { data: config } = useConfig({
    staleTime: 0,
    refetchInterval: POLL_INTERVAL_MS,
  });
  const mePreferences = useMePreferences();
  const updateMePreferences = useUpdateMePreferences();
  const telegramSubscription = useTelegramSubscription();
  const updateTelegramSubscription = useUpdateTelegramSubscription();
  const [notifyError, setNotifyError] = useState<string | null>(null);
  const openGate = tradingOpenGate({
    status: status ?? null,
    execEnabled: config?.exec_enabled ?? null,
    statusLoading,
  });
  const { flag: justChecked, trigger: showJustChecked } = useTransientFlag();
  const prevUpdatedAt = useRef<string | null>(null);
  const now = useNow();

  const hasStatus = status != null;
  useEffect(() => {
    if (location.hash !== "#trust") return;
    document.getElementById("trust")?.scrollIntoView?.({ block: "start" });
  }, [location.hash, location.key, hasStatus]);

  const expertsSection = useRef<HTMLDetailsElement>(null);
  const blockedSection = useRef<HTMLElement>(null);
  useEffect(() => {
    if (statusFilter !== "blocked") return;
    (blockedSection.current ?? expertsSection.current)?.scrollIntoView?.({ block: "start" });
  }, [statusFilter]);

  const rawCandidates = status?.screener_raw_candidates ?? null;
  const postCostCandidates = status?.screener_post_cost_candidates ?? null;
  const runtimeStrategyTypes = OPPORTUNITY_STRATEGY_TYPES.filter(
    (strategyType) => status?.screener_drop_counters_by_strategy?.[strategyType] !== undefined
  );
  const selectedStrategyInactive =
    strategyFilter !== "all" &&
    runtimeStrategyTypes.length > 0 &&
    !runtimeStrategyTypes.includes(strategyFilter);
  const runtimeStrategiesLabel =
    runtimeStrategyTypes.length > 0
      ? runtimeStrategyTypes
          .map((strategyType) => OPPORTUNITY_STRATEGY_LABEL[strategyType])
          .join(", ")
      : "initializing";
  const showTelegramLaunchHint =
    Boolean(error && error.includes("401")) && !hasTelegramWebAppContext();
  const hiddenDeals = mePreferences.data?.hidden_deals ?? [];
  const visibleRows = data ? filterHiddenDeals(data.opportunities, hiddenDeals) : [];
  const combined = combineDeals(visibleRows);
  const traderCards = traderCombinedDeals(combined);
  const blockedCards = blockedCombinedDeals(combined);
  const dangerPriceCards = dangerPriceCombinedDeals(combined);
  const traderItems = traderCards.map((deal) => deal.item);
  const hiddenFromFeedCount = (data?.opportunities.length ?? 0) - visibleRows.length;
  const readyCount = traderCards.filter((deal) => deal.status === "ready").length;
  const watchingCount = traderCards.filter((deal) => deal.status === "watching").length;
  const browsingAll =
    statusFilter === "all" && sortKey === "priority" && activeSearch.trim() === "";
  const showReadyEmptyBanner = Boolean(data) && readyCount === 0 && browsingAll;
  const showList = Boolean(data) && (traderItems.length > 0 || !browsingAll);
  const serverStarting = transportState === "starting" && !data?.updated_at;
  const emptyCopy = serverStarting
    ? {
        title: "Server is starting",
        description:
          "It has just restarted and is loading the first prices. This usually takes a few minutes. Deals will appear here by themselves.",
      }
    : emptyDealsCopy(traderItems);
  const canExecuteFromFeed = openGate.allowed && !personalized;
  const canNotifyInTelegram =
    telegramSubscription.available && telegramSubscription.canManage;
  const showBlockedOnTraderList = statusFilter === "blocked";
  // The Blocked tile leads to these pairs, so they then go above the expert panels:
  // those are several phone screens long and still grow while they load.
  const blockedPairs = blockedCards.length > 0 && (
    <section ref={blockedSection} aria-label="Blocked pairs">
      <h2 className={styles.sectionTitle}>Blocked pairs</h2>
      <p className={styles.sectionHint}>
        These pairs are hidden from the trader list because every strategy is Blocked.
      </p>
      {blockedCards.map((deal) => (
        <OpportunityCard
          key={deal.key}
          item={deal.item}
          updatedAt={data?.updated_at ?? null}
          now={now}
          strategies={deal.strategies}
        />
      ))}
    </section>
  );

  const subscribeTelegramAlerts = () => {
    setNotifyError(null);
    updateTelegramSubscription.mutate(true, {
      onError: (err) => {
        setNotifyError(err instanceof Error ? err.message : "Could not turn on Telegram alerts");
      },
    });
  };

  const toggleExperts = (event: MouseEvent<HTMLElement>) => {
    event.preventDefault();
    if (expertsVisible) {
      setSearchDraft(null);
      setExpertsOpen(false);
      if (statusFilter === "blocked") setBlockedExpertsDismissed(true);
      return;
    }
    setExpertsOpen(true);
    setBlockedExpertsDismissed(false);
  };

  const handleRefresh = async () => {
    prevUpdatedAt.current = data?.updated_at ?? null;
    const result = await refetch();
    const newUpdatedAt = result.data?.updated_at ?? null;
    if (newUpdatedAt && newUpdatedAt === prevUpdatedAt.current) {
      showJustChecked();
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Deals</h1>
          {data && readyCount > 0 && (
            <p className={styles.plainSummary} role="status">
              Ready to enter now: {readyCount}
            </p>
          )}
          {selectedStrategyInactive && (
            <div className={styles.strategyWarning} role="status">
              Selected strategy is not active in runtime. Switch to an active strategy or restart
              runtime with the desired strategy set.
            </div>
          )}
          {personalized && (
            <div className={styles.strategyWarning} role="status">
              This list is a preview for your chosen style. Open from the shared list.{" "}
              <button
                type="button"
                className={styles.resetButton}
                onClick={() => updateMePreferences.mutate({ preset: null, runbook_overrides: {} })}
                disabled={updateMePreferences.isPending}
              >
                Use shared list
              </button>
            </div>
          )}
        </div>
      </div>

      <WelcomeHint />

      {data && (
        <div className={styles.statusFilter}>
          <StatsGrid
            items={traderItems}
            blockedCount={blockedCards.length}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
          />
        </div>
      )}

      <DealsTrustBlock
        status={status}
        execEnabled={config?.exec_enabled ?? null}
        statusLoading={statusLoading}
        now={now}
        deals={visibleRows}
        readyCount={readyCount}
        updatedAt={data?.updated_at ?? null}
      />

      {(config || status || data) && (
        <details ref={expertsSection} className={styles.systemSection} open={expertsVisible}>
          <summary className={styles.systemSummary} onClick={toggleExperts}>
            <span>For experts: system numbers and controls</span>
            <span>{expertsVisible ? "▲" : "▼"}</span>
          </summary>
          {expertsVisible && (
            <div className={styles.systemContent}>
              <div className={styles.filterRow}>
                <label htmlFor="opportunities-strategy-filter" className={styles.filterLabel}>
                  Strategy
                </label>
                <select
                  id="opportunities-strategy-filter"
                  className={styles.filterSelect}
                  value={strategyFilter}
                  onChange={(event) => setStrategyFilter(event.target.value as StrategyFilter)}
                  aria-label="Filter deals by strategy"
                >
                  <option value="all">All strategies</option>
                  {OPPORTUNITY_STRATEGY_TYPES.map((strategyType) => (
                    <option key={strategyType} value={strategyType}>
                      {OPPORTUNITY_STRATEGY_LABEL[strategyType]}
                    </option>
                  ))}
                </select>
                {!isDefault && (
                  <button
                    type="button"
                    className={styles.resetButton}
                    onClick={() => {
                      setSearchDraft(null);
                      resetToDefaults();
                    }}
                    aria-label="Reset filters to defaults"
                  >
                    Reset filters
                  </button>
                )}
              </div>
              <OpportunityFilters
                search={search}
                onSearchChange={setSearch}
                onDraftChange={setSearchDraft}
                sortKey={sortKey}
                onSortKeyChange={setSortKey}
              />
              <div className={styles.summaryRow}>
                <span className={styles.summaryPill}>count: {data?.count ?? "—"}</span>
                <span className={styles.summaryPill}>ready: {data?.ready_count ?? "—"}</span>
                <span className={styles.summaryPill}>strategy: {strategyFilter}</span>
                <span className={styles.summaryPill}>
                  profile: {personalized ? "personalized" : "runtime"}
                </span>
                <span className={styles.summaryPill}>
                  runtime strategies: {runtimeStrategiesLabel}
                </span>
                <span className={styles.summaryPill}>raw: {rawCandidates ?? "—"}</span>
                <span className={styles.summaryPill}>post-cost: {postCostCandidates ?? "—"}</span>
              </div>
              {showBlockedOnTraderList && blockedPairs}
              <DealsHealthExperts
                config={config}
                status={status}
                mePreferences={mePreferences.data ?? null}
                now={now}
                fetchedAt={fetchedAt}
                transport={{
                  usesWs: usesWsTransport,
                  personalized: Boolean(personalized),
                  state: transportState,
                  reconnectAttempt,
                  authRetryAttempt,
                  authStatus,
                  authRetryAfterSeconds,
                  authDetail,
                  transportDetail,
                  onRetry: retryConnection,
                  updatedAt: data?.updated_at ?? null,
                }}
              />
              {!showBlockedOnTraderList && blockedPairs}
              {dangerPriceCards.length > 0 && (
                <section aria-label="Wrong-token pairs">
                  <h2 className={styles.sectionTitle}>Wrong-token pairs</h2>
                  <p className={styles.sectionHint}>
                    These pairs are hidden from the trader list because the two venue prices look
                    like different coins. The card still shows Ready, On watch, or Blocked.
                  </p>
                  {dangerPriceCards.map((deal) => (
                    <OpportunityCard
                      key={deal.key}
                      item={deal.item}
                      updatedAt={data?.updated_at ?? null}
                      now={now}
                      strategies={deal.strategies}
                    />
                  ))}
                </section>
              )}
            </div>
          )}
        </details>
      )}

      <div className={styles.hint} role="status">
        {justChecked ? "Already up to date" : ""}
      </div>

      {error && (
        <div className={styles.errorBox} role="alert">
          Error: {error}{" "}
          <button
            className={styles.retryButton}
            onClick={() => refetch()}
            aria-label="Retry loading opportunities"
          >
            Retry
          </button>
          {showTelegramLaunchHint && (
            <p>This operator page requires Telegram session auth. Open it from the bot Mini App.</p>
          )}
        </div>
      )}

      {loading && !data && (
        <>
          <OpportunityCardSkeleton />
          <OpportunityCardSkeleton />
          <OpportunityCardSkeleton />
        </>
      )}

      {showReadyEmptyBanner && (
        <EmptyState
          title={emptyCopy.title}
          description={emptyCopy.description}
          actionHref="#trust"
          actionLabel="Why so few"
        >
          {notifyError && (
            <div className={styles.errorBox} role="alert">
              {notifyError}
            </div>
          )}
          {canNotifyInTelegram &&
            (telegramSubscription.subscribed ? (
              <>
                <p className={styles.notifyStatus} role="status">
                  Telegram alerts are on — we will message you when a deal is ready.
                </p>
                <Link to="/settings/display-alerts#notifications" className={styles.notifyLink}>
                  Manage in Settings
                </Link>
              </>
            ) : (
              <button
                type="button"
                className={styles.notifyButton}
                disabled={updateTelegramSubscription.isPending}
                onClick={subscribeTelegramAlerts}
              >
                {updateTelegramSubscription.isPending ? "Turning on…" : "Notify me in Telegram"}
              </button>
            ))}
          {watchingCount > 0 && (
            <button
              type="button"
              className={styles.resetButton}
              onClick={() => setStatusFilter("watching")}
            >
              Show deals on watch
            </button>
          )}
        </EmptyState>
      )}

      {showList && data && !showBlockedOnTraderList && (
        <OpportunitiesList
          items={traderItems}
          combined={traderCards}
          updatedAt={data.updated_at ?? null}
          now={now}
          sortKey={sortKey}
          onSortKeyChange={setSortKey}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          search={activeSearch}
          onSearchChange={setSearch}
          showControls={false}
          showBlocked={false}
          onExecute={canExecuteFromFeed ? setSelectedOpportunity : undefined}
        />
      )}

      {showBlockedOnTraderList && (
        <EmptyState
          title="Blocked pairs stay under For experts"
          description="A pair whose strategies are all Blocked is not shown on the trader list."
        />
      )}

      {data && hiddenDeals.length > 0 && (
        <div className={styles.hiddenNote} role="status">
          <span>
            {hiddenFromFeedCount > 0
              ? `${hiddenFromFeedCount} hidden ${hiddenFromFeedCount === 1 ? "deal" : "deals"} excluded from this list.`
              : `${hiddenDeals.length} hidden ${hiddenDeals.length === 1 ? "deal" : "deals"} saved.`}
          </span>
          <Link to="/settings/display-alerts#hidden-deals" className={styles.notifyLink}>
            Manage hidden deals
          </Link>
        </div>
      )}

      <FloatingRefreshButton
        fetching={fetching}
        onClick={handleRefresh}
        label="Refresh opportunities"
      />

      {selectedOpportunity && (
        <ExecutionSheet
          opportunity={selectedOpportunity}
          onClose={() => setSelectedOpportunity(null)}
        />
      )}
    </div>
  );
}
