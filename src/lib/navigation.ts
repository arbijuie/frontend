import {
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
 * Default bottom menu while live auto-entry cannot be armed:
 * Deals | Settings | Backtest | More.
 * Health (`/status`) stays routable for deep links/ops but is not a bar tab.
 * Auto/Positions stay reachable under More → For experts until live entry is allowed.
 */
export const NAV_ITEMS: readonly NavItem[] = [
  { to: "/", label: "Deals", icon: LineChart },
  { to: "/settings", label: "Settings", icon: Settings },
  { to: "/backtest", label: "Backtest", icon: FlaskConical },
  {
    to: "/more",
    label: "More",
    icon: MoreHorizontal,
    matchPrefixes: ["/learn", "/welcome"],
  },
];

/**
 * Live-entry bottom menu: replaces Settings with Auto when this user can arm live entry.
 * Settings stays one More row (whole Settings home), and More stays highlighted on /settings.
 * Backtest stays on the bar just before More. Health is not on the bar.
 */
export const LIVE_NAV_ITEMS: readonly NavItem[] = [
  { to: "/", label: "Deals", icon: LineChart },
  { to: "/automation", label: "Auto", icon: Bot },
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

/** One Settings home row under More when live mode removed Settings from the bar. */
const LIVE_SETTINGS_SECTION: MoreSection = {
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
 * Default More has Learn + For experts only (Settings is on the bar; Backtest is on the bar).
 * Do not add Style / Notifications / Hidden deals / Language rows under More.
 * Product (`/learn/about`) stays routable for deep links and in-app links, but is not a More
 * row — modes are chosen in Settings, and capability explanation lives in How it works.
 * Journal (`/learn/journal`) stays off More until backtest capture is on.
 */
export const MORE_SECTIONS: readonly MoreSection[] = [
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
        to: "/learn/statistics",
        label: "Results so far",
        description: "How many deals the app finds and how good they are.",
        icon: BarChart3,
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
        label: "Pre-trade check",
        description: "Check a trade before it runs.",
        icon: Play,
      },
      {
        to: "/operations",
        label: "System logs",
        description: "Runtime operations and recovery.",
        icon: Wrench,
      },
    ],
  },
];

/**
 * Live mode: prepend one Settings row under More, and omit Auto from For experts when Auto
 * already sits on the primary bar. Backtest never appears under More (it is on the bar).
 */
export function getMoreSections(canArmLiveEntry: boolean): readonly MoreSection[] {
  const sections = canArmLiveEntry
    ? MORE_SECTIONS.map((section) =>
        section.title === "For experts"
          ? {
              ...section,
              items: section.items.filter((item) => item.to !== "/automation"),
            }
          : section
      )
    : MORE_SECTIONS;
  return canArmLiveEntry ? [LIVE_SETTINGS_SECTION, ...sections] : sections;
}

/** Operator garage / Mini App home (Deals). */
export const OPERATOR_HOME_PATH = "/";

export const APP_NAME = "Arbijuie";

export function formatPageTitle(section: string): string {
  return `${section} · ${APP_NAME}`;
}
