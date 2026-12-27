import {
  Bell,
  BookOpen,
  Briefcase,
  Bot,
  Building2,
  FlaskConical,
  LineChart,
  MoreHorizontal,
  Play,
  ShieldCheck,
  SlidersHorizontal,
  Wrench,
  type LucideIcon,
  Rocket,
  BarChart3,
} from "lucide-react";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Extra path prefixes that keep this item highlighted (pages reached from it). */
  matchPrefixes?: readonly string[];
}

/** Display & alerts (group 1 of the Settings → More split). */
export const DISPLAY_ALERTS_PATH = "/settings/display-alerts";

/** Legacy personal group paths — redirect to Display & alerts Style. */
export const DEAL_READINESS_PATH = "/settings/deal-readiness";
export const SIZING_CAPITAL_PATH = "/settings/sizing-capital";
export const RISK_SAFETY_PATH = "/settings/risk-safety";
export const STRATEGY_TUNING_PATH = "/settings/strategy-tuning";

/** Style section on Display & alerts (preset + meaning-grouped fields). */
export const DISPLAY_ALERTS_STYLE_PATH = `${DISPLAY_ALERTS_PATH}#style`;

/** Fees & venues (group 6, read-only). */
export const FEES_VENUES_PATH = "/settings/fees-venues";

/** Shared defaults & operator runtime (group 7). */
export const SHARED_DEFAULTS_PATH = "/settings/shared-defaults";

/**
 * Hashes that used to live on `/settings` and now redirect to Display & alerts.
 * Other `/settings` hashes (and bare `/settings`) redirect to Shared defaults.
 */
export const DISPLAY_ALERTS_HASHES: ReadonlySet<string> = new Set([
  "style",
  "notifications",
  "hidden-deals",
]);

/**
 * Locked bottom menu: Deals · Backtest · My open deals · Auto · More.
 * Auto stays on the bar even when trading is off. Labels stay short so five tabs fit a phone.
 */
export const NAV_ITEMS: readonly NavItem[] = [
  { to: "/", label: "Deals", icon: LineChart },
  { to: "/backtest", label: "Backtest", icon: FlaskConical },
  { to: "/positions", label: "Open deals", icon: Briefcase },
  { to: "/automation", label: "Auto", icon: Bot },
  {
    to: "/more",
    label: "More",
    icon: MoreHorizontal,
    matchPrefixes: ["/learn", "/welcome", "/settings", "/execution", "/operations"],
  },
];

/** Live-entry no longer changes the bar. Auto is always present. */
export const LIVE_NAV_ITEMS: readonly NavItem[] = NAV_ITEMS;

export function getNavItems(canArmLiveEntry?: boolean): readonly NavItem[] {
  void canArmLiveEntry;
  return NAV_ITEMS;
}

export interface MoreSection {
  title: string;
  items: readonly { to: string; label: string; description: string; icon: LucideIcon }[];
}

const TRADER_SECTION: MoreSection = {
  title: "Getting started",
  items: [
    {
      to: "/welcome",
      label: "Getting started",
      description: "Three short screens: what the app does, three risks, then a style choice.",
      icon: Rocket,
    },
    {
      to: "/learn/how-it-works",
      label: "How it works",
      description: "How a deal makes money, and what Ready, On watch, and Blocked mean.",
      icon: BookOpen,
    },
    {
      to: DISPLAY_ALERTS_PATH,
      label: "Display & alerts",
      description: "Trading style, Telegram alerts, and hidden deals.",
      icon: Bell,
    },
  ],
};

const EXPERTS_SECTION: MoreSection = {
  title: "For experts",
  items: [
    {
      to: "/learn/statistics",
      label: "Statistics",
      description: "Screener coverage, deal grades, venues, and signal quality.",
      icon: BarChart3,
    },
    {
      to: FEES_VENUES_PATH,
      label: "Fees & venues",
      description: "Live fees, paired venues, and book-fetch knobs.",
      icon: Building2,
    },
    {
      to: "/learn/onboarding",
      label: "Check connection",
      description: "Confirm this device can reach the app and the exchanges.",
      icon: ShieldCheck,
    },
    {
      to: SHARED_DEFAULTS_PATH,
      label: "Shared defaults",
      description: "Everyone-affecting runbook defaults and operator runtime snapshot.",
      icon: SlidersHorizontal,
    },
    {
      to: "/execution/preflight",
      label: "Execution readiness",
      description: "Mode, gate, blockers, and candidate.",
      icon: Play,
    },
    {
      to: "/operations",
      label: "Operations",
      description: "Manual open and close, venue accounts, guardrails, and snapshot health.",
      icon: Wrench,
    },
  ],
};

/**
 * More order: trader rows, then For experts.
 * Backtest, My open deals, and Auto stay on the bar.
 * Health is not a screen: `/status` reaches the trust block on Deals.
 */
export const MORE_SECTIONS: readonly MoreSection[] = [TRADER_SECTION, EXPERTS_SECTION];

export function getMoreSections(canArmLiveEntry?: boolean): readonly MoreSection[] {
  void canArmLiveEntry;
  return MORE_SECTIONS;
}

/** Operator garage / Mini App home (Deals). */
export const OPERATOR_HOME_PATH = "/";

export const APP_NAME = "Arbijuie";

/** Deep-link target for former Health addresses. */
export const DEALS_TRUST_PATH = "/#trust";

export function formatPageTitle(section: string): string {
  return `${section} · ${APP_NAME}`;
}
