import pageStyles from "../../styles/Page.module.scss";
import PageHeader from "../../components/PageHeader/PageHeader";
import { usePageTitle } from "../../hooks/usePageTitle";
import SettingsScreenerPanel from "../SettingsScreenerPanel/SettingsScreenerPanel";

/**
 * Shared defaults & operator runtime (More → Settings group 7).
 * Everyone-affecting runbook editor (`PATCH /config`) plus remaining live snapshot
 * (fees/venues live on their own More item).
 */
const SharedDefaultsPage = () => {
  usePageTitle("Shared defaults");

  return (
    <div className={pageStyles.page}>
      <PageHeader
        title="Shared defaults"
        subtitle="Operator runbook defaults for every user, plus a read-only runtime snapshot."
      />
      <SettingsScreenerPanel hidePersonal snapshotMode="without-fees-venues" />
    </div>
  );
};

export default SharedDefaultsPage;
