import { useContext } from "react";
import { QueryClientContext } from "@tanstack/react-query";
import styles from "./Nav.module.scss";
import { Link, useLocation } from "react-router-dom";
import { getNavItems, NAV_ITEMS, type NavItem } from "../../lib/navigation";
import { useMePreferences } from "../../hooks/useMePreferences";

const startsWithPath = (pathname: string, base: string) =>
  pathname === base || pathname.startsWith(`${base}/`);

function itemMatchLength(pathname: string, item: NavItem): number {
  if (item.to === "/") {
    return pathname === "/" ? 1 : 0;
  }
  if (startsWithPath(pathname, item.to)) {
    return item.to.length;
  }
  let best = 0;
  for (const prefix of item.matchPrefixes ?? []) {
    if (startsWithPath(pathname, prefix)) {
      best = Math.max(best, prefix.length);
    }
  }
  return best;
}

const NavLinks = ({ items }: { items: readonly NavItem[] }) => {
  const { pathname } = useLocation();
  // Prefer the most specific match so Stats owns /learn/statistics while More
  // still covers the other /learn/* pages via matchPrefixes.
  let activeIndex = -1;
  let bestLength = 0;
  items.forEach((item, index) => {
    const length = itemMatchLength(pathname, item);
    if (length > bestLength) {
      bestLength = length;
      activeIndex = index;
    }
  });

  return (
    <nav className={styles.nav} aria-label="Primary">
      {items.map(({ to, label, icon: Icon }, index) => {
        const active = index === activeIndex;
        return (
          <Link
            key={to}
            to={to}
            aria-current={active ? "page" : undefined}
            className={`${styles.item} ${active ? styles.active : ""}`}
          >
            <Icon className={styles.icon} aria-hidden="true" />
            <span className={styles.label}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
};

const NavWithPreferences = () => {
  const { data } = useMePreferences();
  return <NavLinks items={getNavItems(Boolean(data?.can_arm_live_entry))} />;
};

const Nav = () => {
  const hasQueryClient = useContext(QueryClientContext) != null;
  if (!hasQueryClient) {
    return <NavLinks items={NAV_ITEMS} />;
  }
  return <NavWithPreferences />;
};

export default Nav;
