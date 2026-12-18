import { describe, expect, it } from "vitest";
import { Settings, SlidersHorizontal } from "lucide-react";
import {
  getMoreSections,
  getNavItems,
  LIVE_NAV_ITEMS,
  MORE_SECTIONS,
  NAV_ITEMS,
} from "./navigation";

describe("navigation registry (Stats on bar, Settings in More)", () => {
  it.each([
    {
      canArmLiveEntry: false,
      bar: ["Deals", "Stats", "Backtest", "More"],
      hrefs: ["/", "/learn/statistics", "/backtest", "/more"],
      moreTitles: ["Settings", "Learn", "For experts"],
      expertHrefs: [
        "/status",
        "/config",
        "/automation",
        "/positions",
        "/execution/preflight",
        "/operations",
      ],
    },
    {
      canArmLiveEntry: true,
      bar: ["Deals", "Auto", "Stats", "Backtest", "More"],
      hrefs: ["/", "/automation", "/learn/statistics", "/backtest", "/more"],
      moreTitles: ["Settings", "Learn", "For experts"],
      expertHrefs: ["/status", "/config", "/positions", "/execution/preflight", "/operations"],
    },
  ])(
    "maps canArmLiveEntry=$canArmLiveEntry to the chrome matrix",
    ({ canArmLiveEntry, bar, hrefs, moreTitles, expertHrefs }) => {
      const nav = getNavItems(canArmLiveEntry);
      expect(nav.map((item) => item.label)).toEqual(bar);
      expect(nav.map((item) => item.to)).toEqual(hrefs);
      expect(nav.some((item) => item.to === "/status")).toBe(false);
      expect(nav.some((item) => item.to === "/settings")).toBe(false);

      const more = getMoreSections(canArmLiveEntry);
      expect(more.map((section) => section.title)).toEqual(moreTitles);

      const experts = more.find((section) => section.title === "For experts");
      expect(experts?.items.map((item) => item.to)).toEqual(expertHrefs);
      expect(experts?.items.some((item) => item.to === "/backtest")).toBe(false);
      expect(experts?.items.some((item) => item.to === "/learn/statistics")).toBe(false);
      const fullConfig = experts?.items.find((item) => item.to === "/config");
      expect(fullConfig?.label).toBe("Full config");
      expect(fullConfig?.icon).toBe(SlidersHorizontal);
      expect(fullConfig?.icon).not.toBe(Settings);
      expect(experts?.items.find((item) => item.to === "/operations")?.label).toBe("Operations");
      expect(experts?.items.find((item) => item.to === "/status")?.label).toBe("Health");

      const settings = more.find((section) => section.title === "Settings");
      expect(settings?.items.map((item) => item.to)).toEqual(["/settings"]);
      expect(settings?.items.some((item) => item.to.includes("#"))).toBe(false);
      expect(
        nav.find((item) => item.to === "/more")?.matchPrefixes?.includes("/settings")
      ).toBe(true);
      expect(
        nav.find((item) => item.to === "/more")?.matchPrefixes?.includes("/learn")
      ).toBe(true);

      const moreHrefs = more.flatMap((section) => section.items.map((item) => item.to));
      expect(moreHrefs).not.toContain("/learn/statistics");
      expect(moreHrefs).not.toContain("/backtest");
    }
  );

  it("keeps MORE_SECTIONS as the base with Settings first and no Stats/Backtest rows", () => {
    expect(MORE_SECTIONS.map((section) => section.title)).toEqual([
      "Settings",
      "Learn",
      "For experts",
    ]);
    expect(MORE_SECTIONS).toEqual(getMoreSections(false));
    const experts = MORE_SECTIONS.find((section) => section.title === "For experts");
    expect(experts?.items.map((item) => item.to)).not.toContain("/backtest");
    expect(experts?.items.map((item) => item.to)).not.toContain("/learn/statistics");
    expect(experts?.items.some((item) => item.to.includes("#"))).toBe(false);
    expect(experts?.items.find((item) => item.to === "/config")?.label).toBe("Full config");
  });

  it("gives every More row a unique path and omits Product/Journal/Stats from the menu", () => {
    for (const canArmLiveEntry of [false, true]) {
      const hrefs = getMoreSections(canArmLiveEntry).flatMap((section) =>
        section.items.map((item) => item.to)
      );
      expect(hrefs).toEqual([...new Set(hrefs)]);
      expect(hrefs).not.toContain("/learn/about");
      expect(hrefs).not.toContain("/learn/journal");
      expect(hrefs).not.toContain("/learn/statistics");
      expect(hrefs).not.toContain("/product");
      expect(hrefs).not.toContain("/backtest");
      // Health is under For experts for discoverability, not on the bar.
      expect(hrefs).toContain("/status");
      expect(getNavItems(canArmLiveEntry).some((item) => item.to === "/status")).toBe(false);
    }
    const learn = MORE_SECTIONS.find((section) => section.title === "Learn");
    expect(learn?.items.map((item) => item.to)).toEqual([
      "/welcome",
      "/learn/how-it-works",
      "/learn/glossary",
      "/learn/onboarding",
    ]);
    expect(learn?.items.find((item) => item.to === "/welcome")?.description).toMatch(
      /Three short screens/
    );
  });

  it("exports default four-item and live five-item bars with Stats and Backtest before More", () => {
    expect(NAV_ITEMS.map((item) => item.label)).toEqual([
      "Deals",
      "Stats",
      "Backtest",
      "More",
    ]);
    expect(LIVE_NAV_ITEMS.map((item) => item.label)).toEqual([
      "Deals",
      "Auto",
      "Stats",
      "Backtest",
      "More",
    ]);
  });
});
