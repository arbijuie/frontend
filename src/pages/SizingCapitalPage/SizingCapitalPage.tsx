import pageStyles from "../../styles/Page.module.scss";
import PageHeader from "../../components/PageHeader/PageHeader";
import { usePageTitle } from "../../hooks/usePageTitle";
import { SIZING_CAPITAL_FIELDS } from "../../lib/settingsLabels";
import SettingsScreenerPanel from "../SettingsScreenerPanel/SettingsScreenerPanel";

/**
 * Sizing & capital (More → Settings group 3).
 * How large a deal can be and how long you assume it runs.
 */
const SizingCapitalPage = () => {
  usePageTitle("Sizing & capital");

  return (
    <div className={pageStyles.page}>
      <PageHeader
        title="Sizing & capital"
        subtitle="How large a deal can be and how long you assume it runs."
      />
      <SettingsScreenerPanel
        personalVisibleFields={SIZING_CAPITAL_FIELDS}
        personalGroupLabel="Sizing & capital"
        personalSectionTitle="Sizing & capital"
        personalIntro="Personal deal size and hold assumptions for your Deals feed. Style under Display & alerts sets the preset base; overrides here win until you apply a new style."
        hideExperts
      />
    </div>
  );
};

export default SizingCapitalPage;
