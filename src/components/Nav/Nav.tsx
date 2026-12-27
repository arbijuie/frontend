import styles from "./Nav.module.scss";
import { Link, useLocation } from "react-router-dom";
import { NAV_ITEMS, type NavItem } from "../../lib/navigation";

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

const Nav = () => {
  const { pathname } = useLocation();
  const items = NAV_ITEMS;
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
        const accessibleName = to === "/positions" ? "My open deals" : label;
        return (
          <Link
            key={to}
            to={to}
            aria-current={active ? "page" : undefined}
            aria-label={accessibleName}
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

export default Nav;
