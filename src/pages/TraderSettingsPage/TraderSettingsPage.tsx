import { Navigate, useLocation } from "react-router-dom";
import {
  DISPLAY_ALERTS_HASHES,
  DISPLAY_ALERTS_PATH,
  SHARED_DEFAULTS_PATH,
} from "../../lib/navigation";

/**
 * Legacy `/settings` hub — redirects only (no fields).
 * Display & alerts hashes → `/settings/display-alerts` (hash kept for in-page scroll).
 * Everything else (including bare `/settings`) → Shared defaults at page top (hash dropped
 * so legacy `#shared-screener` / `#live-snapshot` do not land mid-page).
 */
const TraderSettingsPage = () => {
  const { hash, search } = useLocation();
  const hashId = hash.replace(/^#/, "");
  if (DISPLAY_ALERTS_HASHES.has(hashId)) {
    return <Navigate to={{ pathname: DISPLAY_ALERTS_PATH, search, hash }} replace />;
  }
  return <Navigate to={{ pathname: SHARED_DEFAULTS_PATH, search }} replace />;
};

export default TraderSettingsPage;
