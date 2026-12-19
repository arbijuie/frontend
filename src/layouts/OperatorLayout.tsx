import { useContext } from "react";
import { Outlet } from "react-router-dom";
import { QueryClientContext } from "@tanstack/react-query";
import Nav from "../components/Nav/Nav";
import AppHeader from "../components/AppHeader/AppHeader";
import SkipLink from "../components/SkipLink/SkipLink";
import MainLandmark from "../components/MainLandmark/MainLandmark";
import RouteAnnouncer from "../components/RouteAnnouncer/RouteAnnouncer";
import RouteErrorBoundary from "../components/RouteErrorBoundary/RouteErrorBoundary";
import ScrollToTop from "../components/ScrollToTop/ScrollToTop";
import OperatorSessionGate from "../components/OperatorSessionGate/OperatorSessionGate";
import OpportunitiesSocketProvider from "../components/OpportunitiesSocketProvider/OpportunitiesSocketProvider";
import DealsWelcomeGate from "../pages/WelcomePage/DealsWelcomeGate";
import styles from "./Layout.module.scss";

const OperatorLayout = () => {
  // App shell tests render this layout without a query client. The gate needs one
  // for preferences, so those renders keep the outlet and skip the first-launch check.
  const hasQueryClient = useContext(QueryClientContext) != null;
  const page = hasQueryClient ? (
    <DealsWelcomeGate>
      <Outlet />
    </DealsWelcomeGate>
  ) : (
    <Outlet />
  );

  return (
    <OperatorSessionGate>
      <OpportunitiesSocketProvider>
        <div className={styles.operatorShell}>
          <ScrollToTop />
          <SkipLink />
          <AppHeader>
            <Nav />
          </AppHeader>
          <MainLandmark>
            <RouteErrorBoundary>{page}</RouteErrorBoundary>
          </MainLandmark>
          <RouteAnnouncer />
        </div>
      </OpportunitiesSocketProvider>
    </OperatorSessionGate>
  );
};

export default OperatorLayout;
