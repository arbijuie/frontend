import {
  Activity,
  BookOpen,
  Briefcase,
  Bot,
  FlaskConical,
  LineChart,
  List,
  MoreHorizontal,
  Play,
  Settings,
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

/**
 * Default bottom menu:
 * Deals | Stats | Backtest | More.
 * Settings lives under More (always). Health (`/status`) stays routable for deep links/ops
 * but is not a bar tab — it appears under More → For experts.
 * Auto/Positions stay under More → For experts until live entry is allowed.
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
 * Settings stays one More row (whole Settings home). More stays highlighted on /settings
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

/** Personal Settings home — always under More (never a bottom-bar tab). */
const SETTINGS_SECTION: MoreSection = {
  title: "Settings",
  items: [
    {
      to: "/settings",
      label: "Settings",
      description: "Personal preferences home (style, alerts, hidden deals, language).",
      icon: Settings,
    },
  ],
};

/**
 * Every page lives under the operator layout, so the bottom menu is on every screen.
 * More always starts with Settings, then Learn, then For experts.
 * Stats (`/learn/statistics`) is on the primary bar — do not duplicate it under Learn.
 * Do not add Style / Notifications / Hidden deals / Language rows under More.
 * Product (`/learn/about`, titled About) stays routable for deep links and in-app links,
 * but is not a More row — modes are chosen in Settings, and capability explanation lives
 * in How it works. Journal (`/learn/journal`) stays off More until backtest capture is on.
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
    title: "For experts",
    items: [
      {
        to: "/status",
        label: "Health",
        description: "Runtime traffic light, exchange feeds, and recovery gates.",
        icon: Activity,
      },
      {
        to: "/config",
        label: "Full config",
        description: "Shared runbook and runtime settings (not personal Settings).",
        icon: SlidersHorizontal,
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
 * Live mode: omit Auto from For experts when Auto already sits on the primary bar.
 * Settings and Stats are never duplicated (Settings always More; Stats always bar).
 */
export function getMoreSections(canArmLiveEntry: boolean): readonly MoreSection[] {
  if (!canArmLiveEntry) {
    return MORE_SECTIONS;
  }
  return MORE_SECTIONS.map((section) =>
    section.title === "For experts"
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
