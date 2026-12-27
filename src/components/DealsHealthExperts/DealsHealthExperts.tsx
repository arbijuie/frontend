import RuntimeKnobsCard from "../RuntimeKnobsCard/RuntimeKnobsCard";
import PipelineDiagnosticsHint from "../PipelineDiagnosticsHint/PipelineDiagnosticsHint";
import StopTradingCard from "../StopTradingCard/StopTradingCard";
import WsTransportHealthCard from "../WsTransportHealthCard/WsTransportHealthCard";
import StatusStatCards from "../StatusStatCards/StatusStatCards";
import StatusDetailsList from "../StatusDetailsList/StatusDetailsList";
import DeepPipelineDiagnostics from "../DeepPipelineDiagnostics/DeepPipelineDiagnostics";
import WsFeedReliabilityList from "../WsFeedReliabilityList/WsFeedReliabilityList";
import RecoveryHealthCard from "../RecoveryHealthCard/RecoveryHealthCard";
import TransportIndicator from "../TransportIndicator/TransportIndicator";
import type { ConfigResponse, StatusResponse } from "../../api/types";
import type { MePreferencesResponse } from "../../api/me-preferences";
import { getLiveUptimeSeconds } from "../../lib/format";
import type { AuthStatus, TransportState } from "../../hooks/useOpportunitiesSocket";

interface DealsHealthExpertsProps {
  config: ConfigResponse | null | undefined;
  status: StatusResponse | null | undefined;
  mePreferences: MePreferencesResponse | null;
  now: Date;
  fetchedAt?: number;
  transport?: {
    usesWs: boolean;
    personalized: boolean;
    state: TransportState;
    reconnectAttempt: number;
    authRetryAttempt: number;
    authStatus: AuthStatus;
    authRetryAfterSeconds: number | null;
    authDetail: string | null;
    transportDetail: string | null;
    onRetry: () => void;
    updatedAt: string | null;
  };
}

/** Former Health expert panels, now under Deals → For experts. */
export default function DealsHealthExperts({
  config,
  status,
  mePreferences,
  now,
  fetchedAt,
  transport,
}: DealsHealthExpertsProps) {
  const liveUptimeSeconds =
    status && fetchedAt != null ? getLiveUptimeSeconds(status.uptime_s, fetchedAt, now) : undefined;

  return (
    <>
      {transport && (
        <div>
          {transport.usesWs ? (
            <TransportIndicator
              state={transport.state}
              reconnectAttempt={transport.reconnectAttempt}
              authRetryAttempt={transport.authRetryAttempt}
              authStatus={transport.authStatus}
              authRetryAfterSeconds={transport.authRetryAfterSeconds}
              authDetail={transport.authDetail}
              transportDetail={transport.transportDetail}
              onRetry={transport.onRetry}
            />
          ) : (
            <p>
              {transport.personalized
                ? "HTTP polling (personal profile active)"
                : "HTTP polling (strategy filter active)"}
            </p>
          )}
          {transport.updatedAt && (
            <p>updated {new Date(transport.updatedAt).toLocaleTimeString()}</p>
          )}
        </div>
      )}
      {config && (
        <RuntimeKnobsCard config={config} mePreferences={mePreferences} editable />
      )}
      {status && <PipelineDiagnosticsHint status={status} />}
      <h2>Stop-Trading Latch</h2>
      <StopTradingCard />
      <h2>Live Transport</h2>
      <WsTransportHealthCard />
      {status && (
        <>
          <StatusStatCards status={status} liveUptimeSeconds={liveUptimeSeconds} />
          <h2>Details</h2>
          <StatusDetailsList status={status} />
          <h2>Pipeline Diagnostics</h2>
          <DeepPipelineDiagnostics status={status} />
          <h2>Market Data Sources</h2>
          <WsFeedReliabilityList status={status} />
          <h2>Recovery Health</h2>
          <RecoveryHealthCard status={status} />
        </>
      )}
    </>
  );
}
