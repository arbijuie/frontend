import pageStyles from "../../styles/Page.module.scss";
import PageHeader from "../../components/PageHeader/PageHeader";
import ConfigAccordion from "../../components/ConfigAccordion/ConfigAccordion";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useConfig } from "../../hooks/useConfig";

/**
 * Fees & venues (More → Settings group 6) — read-only live snapshot.
 * Not runbook-editable; shared defaults live under More → Shared defaults (group 7).
 */
const FeesVenuesPage = () => {
  usePageTitle("Fees & venues");
  const { data, error, loading } = useConfig();

  return (
    <div className={pageStyles.page}>
      <PageHeader
        title="Fees & venues"
        subtitle="Read-only fees, paired venues, and book-fetch knobs currently in effect."
      />
      {error && (
        <div className={pageStyles.errorBox} role="alert">
          Error: {error}
        </div>
      )}
      {loading && !data && <div role="status">Loading fees and venues…</div>}
      {data && (
        <section id="fees-venues" aria-labelledby="fees-venues-heading">
          <h2 id="fees-venues-heading" className={pageStyles.sectionTitle}>
            Live snapshot
          </h2>
          <ConfigAccordion config={data} mode="fees-venues" />
        </section>
      )}
    </div>
  );
};

export default FeesVenuesPage;
