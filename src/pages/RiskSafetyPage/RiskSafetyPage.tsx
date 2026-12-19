import pageStyles from "../../styles/Page.module.scss";
import PageHeader from "../../components/PageHeader/PageHeader";
import { usePageTitle } from "../../hooks/usePageTitle";
import { RISK_SAFETY_FIELDS } from "../../lib/settingsLabels";
import SettingsScreenerPanel from "../SettingsScreenerPanel/SettingsScreenerPanel";

/**
 * Risk & safety (More → Settings group 4).
 * Position/account risk guards and switch-churn brakes.
 */
const RiskSafetyPage = () => {
  usePageTitle("Risk & safety");

  return (
    <div className={pageStyles.page}>
      <PageHeader
        title="Risk & safety"
        subtitle="Position and account risk guards, plus switch-churn brakes."
      />
      <SettingsScreenerPanel
        personalVisibleFields={RISK_SAFETY_FIELDS}
        personalGroupLabel="Risk & safety"
        personalSectionTitle="Risk & safety"
        personalIntro="Personal risk and anti-churn limits for your Deals feed. Style under Display & alerts sets the preset base; overrides here win until you apply a new style."
        hideExperts
      />
    </div>
  );
};

export default RiskSafetyPage;
