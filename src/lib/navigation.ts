import {
  Activity,
  Bell,
  BookOpen,
  Briefcase,
  Bot,
  Filter,
  FlaskConical,
  Gauge,
  LineChart,
  List,
  MoreHorizontal,
  Play,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Wallet,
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

/** Deal readiness filters (group 2). */
export const DEAL_READINESS_PATH = "/settings/deal-readiness";

/** Sizing & capital (group 3). */
export const SIZING_CAPITAL_PATH = "/settings/sizing-capital";

/** Risk & safety (group 4). */
export const RISK_SAFETY_PATH = "/settings/risk-safety";

/** Strategy tuning (group 5). */
export const STRATEGY_TUNING_PATH = "/settings/strategy-tuning";

/**
 * Hashes that used to live on `/settings` and now redirect to Display & alerts.
 * Screener hashes (`#screener`, `#settings-experts`, …) stay on `/settings`.
 */
export const DISPLAY_ALERTS_HASHES: ReadonlySet<string> = new Set([
  "style",
  "notifications",
  "hidden-deals",
]);

/**
 * Default bottom menu:
 * Deals | Stats | Backtest | More.
 * Settings groups live under More (always). Health (`/status`) stays routable for deep links/ops
 * but is not a bar tab — it appears under More → Tools.
 * Auto/Positions stay under More → Tools until live entry is allowed.
 */
export const NAV_ITEMS: readonly NavItem[] = [
  { to: "/", label: "Deals", icon: LineChart },
  { to: "/learn/statistics", label: "Stats", icon: BarChart3 },
  { to: "/backtest", label: "Backtest", icon: FlaskConical },
  {
    to: "/more",
    label: "More",
    icon: MoreHorizontal,
    // /learn/statistics is also matched, but Nav prefers the longer Stats path.
    matchPrefixes: ["/learn", "/welcome", "/settings"],
  },
];

/**
 * Live-entry bottom menu: Auto sits between Deals and Stats (five tabs).
 * Settings groups stay under More. More stays highlighted on `/settings*`
 * and other Learn pages that are not Stats. Backtest stays on the bar just before More.
 */
export const LIVE_NAV_ITEMS: readonly NavItem[] = [
  { to: "/", label: "Deals", icon: LineChart },
  { to: "/automation", label: "Auto", icon: Bot },
  { to: "/learn/statistics", label: "Stats", icon: BarChart3 },
  { to: "/backtest", label: "Backtest", icon: FlaskConical },
  {
    to: "/more",
    label: "More",
    icon: MoreHorizontal,
    matchPrefixes: ["/learn", "/welcome", "/settings"],
  },
];

export function getNavItems(canArmLiveEntry: boolean): readonly NavItem[] {
  return canArmLiveEntry ? LIVE_NAV_ITEMS : NAV_ITEMS;
}

export interface MoreSection {
  title: string;
  items: readonly { to: string; label: string; description: string; icon: LucideIcon }[];
}

/**
 * Settings → More split (in progress).
 * Groups 1–5 have their own rows. Groups 6–7 temporarily stay on Screener (`/settings`).
 */
const SETTINGS_SECTION: MoreSection = {
  title: "Settings",
  items: [
    {
      to: DISPLAY_ALERTS_PATH,
      label: "Display & alerts",
      description: "Style, notifications, and hidden deals.",
      icon: Bell,
    },
    {
      to: DEAL_READINESS_PATH,
      label: "Deal readiness filters",
      description: "Score, volume, open interest, persistence, feed age, and APR floors.",
      icon: Filter,
    },
    {
      to: SIZING_CAPITAL_PATH,
      label: "Sizing & capital",
      description: "Deal size, budget share, volume share, slippage, and hold time.",
      icon: Wallet,
    },
    {
      to: RISK_SAFETY_PATH,
      label: "Risk & safety",
      description: "Margin mode, ADL, correlation caps, and re-entry cooldown.",
      icon: Shield,
    },
    {
      to: STRATEGY_TUNING_PATH,
      label: "Strategy tuning",
      description: "Basis-convergence and cash-and-carry scoring knobs.",
      icon: Gauge,
    },
    {
      to: "/settings",
      label: "Screener",
      description: "Temporary home for fees, venues, and shared defaults (groups 6–7).",
      icon: SlidersHorizontal,
    },
  ],
};

/**
 * Every page lives under the operator layout, so the bottom menu is on every screen.
 * More always starts with Settings, then Learn, then Tools.
 * "For experts" is reserved for collapsed advanced blocks inside Screener (and similar
 * page-local disclosures) — do not reuse that label as a More section title.
 * Stats (`/learn/statistics`) is on the primary bar — do not duplicate it under Learn.
 * Product (`/learn/about`, titled About) stays routable for deep links and in-app links,
 * but is not a More row — modes are chosen in Display & alerts, and capability explanation
 * lives in How it works. Journal (`/learn/journal`) stays off More until backtest capture is on.
 * Backtest never appears under More (it is on the bar).
 */
export const MORE_SECTIONS: readonly MoreSection[] = [
  SETTINGS_SECTION,
  {
    title: "Learn",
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
        description: "How the app finds deals, and what it does not do.",
        icon: BookOpen,
      },
      {
        to: "/learn/glossary",
        label: "Glossary",
        description: "Plain phrases for the checks on a deal.",
        icon: List,
      },
      {
        to: "/learn/onboarding",
        label: "Check connection",
        description: "Confirm this device can reach the app and the exchanges.",
        icon: ShieldCheck,
      },
    ],
  },
  {
    title: "Tools",
    items: [
      {
        to: "/status",
        label: "Health",
        description: "Runtime traffic light, exchange feeds, and recovery gates.",
        icon: Activity,
      },
      {
        to: "/automation",
        label: "Auto",
        description: "Automatic entries when trading is armed.",
        icon: Bot,
      },
      {
        to: "/positions",
        label: "My open deals",
        description: "Positions you hold now.",
        icon: Briefcase,
      },
      {
        to: "/execution/preflight",
        label: "Execution readiness",
        description: "Global execution readiness: mode, gate, blockers, and candidate.",
        icon: Play,
      },
      {
        to: "/operations",
        label: "Operations",
        description: "Open/close actions, positions, guardrails, and snapshot health.",
        icon: Wrench,
      },
    ],
  },
];

/**
 * Live mode: omit Auto from Tools when Auto already sits on the primary bar.
 * Settings groups and Stats are never duplicated (Settings always More; Stats always bar).
 */
export function getMoreSections(canArmLiveEntry: boolean): readonly MoreSection[] {
  if (!canArmLiveEntry) {
    return MORE_SECTIONS;
  }
  return MORE_SECTIONS.map((section) =>
    section.title === "Tools"
      ? {
          ...section,
          items: section.items.filter((item) => item.to !== "/automation"),
        }
      : section
  );
}

/** Operator garage / Mini App home (Deals). */
export const OPERATOR_HOME_PATH = "/";

export const APP_NAME = "Arbijuie";

export function formatPageTitle(section: string): string {
  return `${section} · ${APP_NAME}`;
}
