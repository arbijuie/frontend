import { useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";
import pageStyles from "../../styles/Page.module.scss";
import PageHeader from "../../components/PageHeader/PageHeader";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useConfig } from "../../hooks/useConfig";
import { useMePreferences } from "../../hooks/useMePreferences";
import { DISPLAY_ALERTS_HASHES, DISPLAY_ALERTS_PATH } from "../../lib/navigation";
import SettingsScreenerPanel from "../SettingsScreenerPanel/SettingsScreenerPanel";

/**
 * Temporary Screener home (More → Screener): personal deal filters + For experts.
 * Style / Notifications / Hidden deals live on Display & alerts until groups 2–7 split
 * into their own More items. Legacy `/settings#style|notifications|hidden-deals` redirect.
 */
const TraderSettingsPage = () => {
  usePageTitle("Screener");
  const { hash, search } = useLocation();
  const config = useConfig();
  const mePreferences = useMePreferences();
  const hashId = hash.replace(/^#/, "");
  const redirectToDisplay = DISPLAY_ALERTS_HASHES.has(hashId);

  // Hash targets like #screener mount only after config loads; retry until present.
  useEffect(() => {
    if (redirectToDisplay || !hashId) return;

    let cancelled = false;
    const tryScroll = (): boolean => {
      const target = document.getElementById(hashId);
      if (!target || typeof target.scrollIntoView !== "function") {
        return false;
      }
      target.scrollIntoView();
      return true;
    };

    if (tryScroll()) {
      return;
    }

    const timers = [0, 50, 150, 400].map((ms) =>
      window.setTimeout(() => {
        if (!cancelled) {
          tryScroll();
        }
      }, ms)
    );

    return () => {
      cancelled = true;
      for (const timer of timers) {
        window.clearTimeout(timer);
      }
    };
  }, [hashId, redirectToDisplay, config.data, mePreferences.data]);

  if (redirectToDisplay) {
    return <Navigate to={{ pathname: DISPLAY_ALERTS_PATH, search, hash }} replace />;
  }

  return (
    <div className={pageStyles.page}>
      <PageHeader
        title="Screener"
        subtitle="Remaining personal filters plus shared defaults. Display & alerts, Deal readiness, and Sizing & capital have their own More items."
      />
      <SettingsScreenerPanel />
    </div>
  );
};

export default TraderSettingsPage;
