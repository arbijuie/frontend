import pageStyles from "../../styles/Page.module.scss";
import PageHeader from "../../components/PageHeader/PageHeader";
import { usePageTitle } from "../../hooks/usePageTitle";
import { STRATEGY_TUNING_FIELDS } from "../../lib/settingsLabels";
import SettingsScreenerPanel from "../SettingsScreenerPanel/SettingsScreenerPanel";

/**
 * Strategy tuning (More → Settings group 5).
 * Basis-convergence and cash-and-carry scoring knobs.
 */
const StrategyTuningPage = () => {
  usePageTitle("Strategy tuning");

  return (
    <div className={pageStyles.page}>
      <PageHeader
        title="Strategy tuning"
        subtitle="Basis-convergence and cash-and-carry scoring for your Deals feed."
      />
      <SettingsScreenerPanel
        personalVisibleFields={STRATEGY_TUNING_FIELDS}
        personalGroupLabel="Strategy tuning"
        personalSectionTitle="Strategy tuning"
        personalIntro="Personal strategy scoring knobs for your Deals feed. Style under Display & alerts sets the preset base; overrides here win until you apply a new style."
        hideExperts
      />
    </div>
  );
};

export default StrategyTuningPage;
