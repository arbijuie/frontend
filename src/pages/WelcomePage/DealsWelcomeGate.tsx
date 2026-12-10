import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { hasRuntimeAuth } from "../../api/config";
import { useMePreferences } from "../../hooks/useMePreferences";
import styles from "./WelcomePage.module.scss";

/**
 * Opens /welcome before Deals when this signed-in profile has not finished or skipped it.
 * Other operator routes stay available. The page itself writes the preference.
 */
export default function DealsWelcomeGate({ children }: { children: ReactNode }) {
  const location = useLocation();
  const authed = hasRuntimeAuth();
  const { data, loading } = useMePreferences({ enabled: authed });
  const onDeals = location.pathname === "/" || location.pathname.startsWith("/deals/");

  if (!onDeals || !authed) {
    return children;
  }

  if (data?.tutorial.welcome_completed === false) {
    const from = `${location.pathname}${location.search}`;
    return <Navigate to="/welcome" replace state={{ from }} />;
  }

  if (data == null && loading) {
    return (
      <p className={styles.status} role="status">
        Checking your setup…
      </p>
    );
  }

  return children;
}
