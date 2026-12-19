import { Navigate, useLocation } from "react-router-dom";
import {
  DISPLAY_ALERTS_HASHES,
  DISPLAY_ALERTS_PATH,
  SHARED_DEFAULTS_PATH,
} from "../../lib/navigation";

/**
 * Legacy `/settings` hub — redirects only (no fields).
 * Display & alerts hashes → `/settings/display-alerts`.
 * Everything else (including bare `/settings`) → Shared defaults.
 */
const TraderSettingsPage = () => {
  const { hash, search } = useLocation();
  const hashId = hash.replace(/^#/, "");
  const to = DISPLAY_ALERTS_HASHES.has(hashId) ? DISPLAY_ALERTS_PATH : SHARED_DEFAULTS_PATH;
  return <Navigate to={{ pathname: to, search, hash }} replace />;
};

export default TraderSettingsPage;
