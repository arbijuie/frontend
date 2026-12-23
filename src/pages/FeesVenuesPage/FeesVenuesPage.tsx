import pageStyles from "../../styles/Page.module.scss";
import PageHeader from "../../components/PageHeader/PageHeader";
import ConfigAccordion from "../../components/ConfigAccordion/ConfigAccordion";
import LiveVenueFees from "../../components/LiveVenueFees/LiveVenueFees";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useConfig } from "../../hooks/useConfig";
import { useStatus } from "../../hooks/useStatus";
import { POLL_INTERVAL_MS } from "../../api/config";

/**
 * Fees & venues (More → Settings) — last-pass live taker fees plus venue knobs.
 * Settings seeds stay fallbacks on GET /config and are not labeled as live fees.
 */
const FeesVenuesPage = () => {
  usePageTitle("Fees & venues");
  const { data, error, loading } = useConfig({
    staleTime: 0,
    refetchInterval: POLL_INTERVAL_MS,
  });
  const { data: status, error: statusError, loading: statusLoading } = useStatus();

  return (
    <div className={pageStyles.page}>
      <PageHeader
        title="Fees & venues"
        subtitle="Last screener-pass live taker fees, provenance, and missing-fee causes. Settings seeds are fallbacks, not live venue fees."
      />
      {(error || statusError) && (
        <div className={pageStyles.errorBox} role="alert">
          Error: {error || statusError}
        </div>
      )}
      {(loading && !data) || (statusLoading && !status) ? (
        <div role="status">Loading fees and venues…</div>
      ) : null}
      {data && (
        <section id="fees-venues" aria-labelledby="fees-venues-heading">
          <h2 id="fees-venues-heading" className={pageStyles.sectionTitle}>
            Live venue fees
          </h2>
          <LiveVenueFees config={data} status={status} />
          <ConfigAccordion config={data} mode="fees-venues" />
        </section>
      )}
    </div>
  );
};

export default FeesVenuesPage;
