import { useLayoutEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

/**
 * On pathname changes without a hash, reset window scroll so More → deep Settings
 * rows (e.g. Shared defaults) open at the top instead of mid-page.
 * Hash targets (Display & alerts #style, etc.) are left to the destination page.
 * Skips the initial mount so the first painted route is not forced to top.
 */
const ScrollToTop = () => {
  const { pathname, hash } = useLocation();
  const isFirstRender = useRef(true);

  useLayoutEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (hash) {
      return;
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
};

export default ScrollToTop;
