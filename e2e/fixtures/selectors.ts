import type { Page } from "@playwright/test";

/** Primary chrome: Deals | Stats | Backtest | More (Settings and Health are not bar tabs). */
export const PRIMARY_NAV_LABELS = [
  "Deals",
  "Stats",
  "Backtest",
  "More",
] as const;

/** Live-entry chrome: Deals | Auto | Stats | Backtest | More (Settings is seven More rows). */
export const LIVE_PRIMARY_NAV_LABELS = [
  "Deals",
  "Auto",
  "Stats",
  "Backtest",
  "More",
] as const;

export function primaryNav(page: Page) {
  return page.getByRole("navigation", { name: "Primary" });
}

export function primaryNavLink(
  page: Page,
  label: (typeof PRIMARY_NAV_LABELS)[number] | (typeof LIVE_PRIMARY_NAV_LABELS)[number]
) {
  return primaryNav(page).getByRole("link", { name: label, exact: true });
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
