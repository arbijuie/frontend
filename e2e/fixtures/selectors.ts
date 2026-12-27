import type { Page } from "@playwright/test";

/** Primary chrome: Deals · Backtest · Open deals · Auto · More */
export const PRIMARY_NAV_LABELS = [
  "Deals",
  "Backtest",
  "Open deals",
  "Auto",
  "More",
] as const;

/** Auto is always on the bar. Same labels as the default menu. */
export const LIVE_PRIMARY_NAV_LABELS = PRIMARY_NAV_LABELS;

export function primaryNav(page: Page) {
  return page.getByRole("navigation", { name: "Primary" });
}

export function primaryNavLink(
  page: Page,
  label: (typeof PRIMARY_NAV_LABELS)[number] | (typeof LIVE_PRIMARY_NAV_LABELS)[number]
) {
  const name = label === "Open deals" ? "My open deals" : label;
  return primaryNav(page).getByRole("link", { name, exact: true });
}

/** Aria-label pattern for Deal Open CTAs on opportunity cards. */
export function openTradeButton(
  page: Page,
  symbol: string,
  longVenue: string,
  shortVenue: string
) {
  return page.getByRole("button", {
    name: `Open trade for ${symbol}, ${longVenue} to ${shortVenue}`,
  });
}
