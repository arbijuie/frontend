import pageStyles from "../../styles/Page.module.scss";
import PageHeader from "../../components/PageHeader/PageHeader";
import { usePageTitle } from "../../hooks/usePageTitle";
import { DEAL_READINESS_FIELDS } from "../../lib/settingsLabels";
import SettingsScreenerPanel from "../SettingsScreenerPanel/SettingsScreenerPanel";

/**
 * Deal readiness filters (More → Settings group 2).
 * Personal profile fields that gate when a deal can show as ready.
 */
const DealReadinessPage = () => {
  usePageTitle("Deal readiness filters");

  return (
    <div className={pageStyles.page}>
      <PageHeader
        title="Deal readiness filters"
        subtitle="What must be true before a deal can show as ready."
      />
      <SettingsScreenerPanel
        personalVisibleFields={DEAL_READINESS_FIELDS}
        personalGroupLabel="Deal readiness"
        personalSectionTitle="Deal readiness filters"
        personalIntro="Personal filters for your Deals feed. Style under Display & alerts sets the preset base; overrides here win until you apply a new style."
        hideExperts
      />
    </div>
  );
};

export default DealReadinessPage;
