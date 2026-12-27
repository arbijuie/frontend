import { describe, expect, it } from "vitest";
import { Bell, SlidersHorizontal } from "lucide-react";
import {
  FEES_VENUES_PATH,
  getMoreSections,
  getNavItems,
  LIVE_NAV_ITEMS,
  MORE_SECTIONS,
  NAV_ITEMS,
  SHARED_DEFAULTS_PATH,
  DISPLAY_ALERTS_PATH,
} from "./navigation";

const BAR_LABELS = ["Deals", "Backtest", "My open deals", "Auto", "More"] as const;
const BAR_HREFS = ["/", "/backtest", "/positions", "/automation", "/more"] as const;
const EXPERT_HREFS = [
  "/learn/statistics",
  FEES_VENUES_PATH,
  "/learn/onboarding",
  SHARED_DEFAULTS_PATH,
  "/execution/preflight",
  "/operations",
] as const;

describe("navigation registry (locked trader menu)", () => {
  it.each([false, true])(
    "keeps Deals · Backtest · My open deals · Auto · More when canArmLiveEntry=%s",
    (canArmLiveEntry) => {
      const nav = getNavItems(canArmLiveEntry);
      expect(nav.map((item) => item.label)).toEqual([...BAR_LABELS]);
      expect(nav.map((item) => item.to)).toEqual([...BAR_HREFS]);
      expect(nav.some((item) => item.to === "/status")).toBe(false);
      expect(nav.some((item) => item.to === "/settings")).toBe(false);

      const more = getMoreSections(canArmLiveEntry);
      expect(more.map((section) => section.title)).toEqual(["Getting started", "For experts"]);

      const started = more.find((section) => section.title === "Getting started");
      expect(started?.items.map((item) => item.to)).toEqual([
        "/welcome",
        "/learn/how-it-works",
        DISPLAY_ALERTS_PATH,
      ]);
      expect(started?.items[0]?.description).toMatch(/Three short screens/);
      expect(started?.items.find((item) => item.to === DISPLAY_ALERTS_PATH)?.icon).toBe(Bell);

      const experts = more.find((section) => section.title === "For experts");
      expect(experts?.items.map((item) => item.to)).toEqual([...EXPERT_HREFS]);
      expect(experts?.items.some((item) => item.to === "/backtest")).toBe(false);
      expect(experts?.items.some((item) => item.to === "/positions")).toBe(false);
      expect(experts?.items.some((item) => item.to === "/automation")).toBe(false);
      expect(experts?.items.some((item) => item.to === "/status")).toBe(false);
      expect(experts?.items.some((item) => item.to === "/config")).toBe(false);
      expect(experts?.items.find((item) => item.to === "/operations")?.label).toBe("Operations");
      expect(experts?.items.find((item) => item.to === SHARED_DEFAULTS_PATH)?.icon).toBe(
        SlidersHorizontal
      );

      expect(
        nav.find((item) => item.to === "/more")?.matchPrefixes?.includes("/settings")
      ).toBe(true);
      expect(
        nav.find((item) => item.to === "/more")?.matchPrefixes?.includes("/learn")
      ).toBe(true);

      const moreHrefs = more.flatMap((section) => section.items.map((item) => item.to));
      expect(moreHrefs).not.toContain("/backtest");
      expect(moreHrefs).not.toContain("/positions");
      expect(moreHrefs).not.toContain("/automation");
      expect(moreHrefs).not.toContain("/status");
      expect(moreHrefs).not.toContain("/config");
      expect(moreHrefs).not.toContain("/settings");
      expect(moreHrefs).not.toContain("/learn/about");
      expect(moreHrefs).not.toContain("/learn/journal");
    }
  );

  it("exports one five-item bar with Auto always present", () => {
    expect(NAV_ITEMS.map((item) => item.label)).toEqual([...BAR_LABELS]);
    expect(LIVE_NAV_ITEMS).toBe(NAV_ITEMS);
    expect(MORE_SECTIONS).toEqual(getMoreSections(false));
  });
});
