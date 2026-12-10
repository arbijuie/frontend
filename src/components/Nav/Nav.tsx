import { useContext } from "react";
import { QueryClientContext } from "@tanstack/react-query";
import styles from "./Nav.module.scss";
import { Link, useLocation } from "react-router-dom";
import { getNavItems, NAV_ITEMS, type NavItem } from "../../lib/navigation";
import { useMePreferences } from "../../hooks/useMePreferences";

const startsWithPath = (pathname: string, base: string) =>
  pathname === base || pathname.startsWith(`${base}/`);

const NavLinks = ({ items }: { items: readonly NavItem[] }) => {
  const { pathname } = useLocation();

  return (
    <nav className={styles.nav} aria-label="Primary">
      {items.map(({ to, label, icon: Icon, matchPrefixes }) => {
        const active =
          to === "/"
            ? pathname === "/"
            : startsWithPath(pathname, to) ||
              (matchPrefixes ?? []).some((prefix) => startsWithPath(pathname, prefix));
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
