import {
  Activity,
  Bell,
  BookOpen,
  Briefcase,
  Bot,
  EyeOff,
  FlaskConical,
  Languages,
  LineChart,
  MoreHorizontal,
  Palette,
  Play,
  Settings,
  ShieldCheck,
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
 * Default bottom menu while live auto-entry cannot be armed: Deals | Health | Settings | More.
 * Auto/Positions stay reachable under More → For experts until live entry is allowed.
 */
export const NAV_ITEMS: readonly NavItem[] = [
  { to: "/", label: "Deals", icon: LineChart },
  { to: "/status", label: "Health", icon: Activity },
  { to: "/settings", label: "Settings", icon: Settings },
  {
    to: "/more",
    label: "More",
    icon: MoreHorizontal,
    matchPrefixes: ["/learn", "/welcome"],
  },
];

/**
 * Live-entry bottom menu (v4 plan item 16): replaces Settings with Auto when this user can arm
 * live entry. Settings stays first under More, and More stays highlighted on /settings.
 */
export const LIVE_NAV_ITEMS: readonly NavItem[] = [
  { to: "/", label: "Deals", icon: LineChart },
  { to: "/automation", label: "Auto", icon: Bot },
  { to: "/status", label: "Health", icon: Activity },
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

/** Every page lives under the operator layout, so the bottom menu is on every screen. */
export const MORE_SECTIONS: readonly MoreSection[] = [
  {
    title: "Settings",
    items: [
      {
        to: "/settings#style",
        label: "Style",
        description: "How strict the deals you see are.",
        icon: Palette,
      },
      {
        to: "/settings#notifications",
        label: "Notifications",
        description: "An alert when a deal is ready.",
        icon: Bell,
      },
      {
        to: "/settings#hidden-deals",
        label: "Hidden deals",
        description: "Deals you hid from your list.",
        icon: EyeOff,
      },
      {
        to: "/settings#language",
        label: "Language",
        description: "The language of this app.",
        icon: Languages,
      },
    ],
  },
  {
    title: "Learn",
    items: [
      {
        to: "/welcome",
        label: "Getting started",
        description: "Four short screens: how deals work and how to read them.",
        icon: Rocket,
      },
      {
        to: "/learn/how-it-works",
        label: "How it works",
        description: "How the app finds deals.",
        icon: BookOpen,
      },
      {
        to: "/learn/glossary",
        label: "Glossary",
        description: "Plain phrases for the checks on a deal.",
        icon: BookOpen,
      },
      {
        to: "/learn/about",
        label: "About the app",
        description: "What the app can and cannot do.",
        icon: BookOpen,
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
        description: "Every shared runtime setting.",
        icon: Settings,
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
        to: "/backtest",
        label: "Backtest",
        description: "Test a strategy on past data.",
        icon: FlaskConical,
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

/** Omit the duplicate Auto row under More when Auto is already promoted to the primary tab bar. */
export function getMoreSections(canArmLiveEntry: boolean): readonly MoreSection[] {
  if (!canArmLiveEntry) return MORE_SECTIONS;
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
