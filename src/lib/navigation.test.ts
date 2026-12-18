import { describe, expect, it } from "vitest";
import { Settings, SlidersHorizontal } from "lucide-react";
import {
  getMoreSections,
  getNavItems,
  LIVE_NAV_ITEMS,
  MORE_SECTIONS,
  NAV_ITEMS,
} from "./navigation";

describe("navigation registry (bar without Health)", () => {
  it.each([
    {
      canArmLiveEntry: false,
      bar: ["Deals", "Settings", "Backtest", "More"],
      hrefs: ["/", "/settings", "/backtest", "/more"],
      moreTitles: ["Learn", "For experts"],
      expertHrefs: [
        "/config",
        "/automation",
        "/positions",
        "/execution/preflight",
        "/operations",
      ],
    },
    {
      canArmLiveEntry: true,
      bar: ["Deals", "Auto", "Backtest", "More"],
      hrefs: ["/", "/automation", "/backtest", "/more"],
      moreTitles: ["Settings", "Learn", "For experts"],
      expertHrefs: ["/config", "/positions", "/execution/preflight", "/operations"],
    },
  ])(
    "maps canArmLiveEntry=$canArmLiveEntry to the chrome matrix",
    ({ canArmLiveEntry, bar, hrefs, moreTitles, expertHrefs }) => {
      const nav = getNavItems(canArmLiveEntry);
      expect(nav.map((item) => item.label)).toEqual(bar);
      expect(nav.map((item) => item.to)).toEqual(hrefs);
      expect(nav.some((item) => item.to === "/status")).toBe(false);

      const more = getMoreSections(canArmLiveEntry);
      expect(more.map((section) => section.title)).toEqual(moreTitles);

      const experts = more.find((section) => section.title === "For experts");
      expect(experts?.items.map((item) => item.to)).toEqual(expertHrefs);
      expect(experts?.items.some((item) => item.to === "/backtest")).toBe(false);
      const fullConfig = experts?.items.find((item) => item.to === "/config");
      expect(fullConfig?.label).toBe("Full config");
      expect(fullConfig?.icon).toBe(SlidersHorizontal);
      expect(fullConfig?.icon).not.toBe(Settings);

      const settings = more.find((section) => section.title === "Settings");
      if (canArmLiveEntry) {
        expect(settings?.items.map((item) => item.to)).toEqual(["/settings"]);
        expect(settings?.items.some((item) => item.to.includes("#"))).toBe(false);
        expect(
          nav.find((item) => item.to === "/more")?.matchPrefixes?.includes("/settings")
        ).toBe(true);
      } else {
        expect(settings).toBeUndefined();
        expect(
          nav.find((item) => item.to === "/more")?.matchPrefixes?.includes("/settings")
        ).toBe(false);
      }
    }
  );

  it("keeps MORE_SECTIONS as the non-live base without Settings prefs or Backtest", () => {
    expect(MORE_SECTIONS.map((section) => section.title)).toEqual(["Learn", "For experts"]);
    expect(MORE_SECTIONS).toEqual(getMoreSections(false));
    const experts = MORE_SECTIONS.find((section) => section.title === "For experts");
    expect(experts?.items.map((item) => item.to)).not.toContain("/backtest");
    expect(experts?.items.some((item) => item.to.includes("#"))).toBe(false);
    expect(experts?.items.find((item) => item.to === "/config")?.label).toBe("Full config");
  });

  it("gives every More row a unique path and omits Product/Journal from the menu", () => {
    for (const canArmLiveEntry of [false, true]) {
      const hrefs = getMoreSections(canArmLiveEntry).flatMap((section) =>
        section.items.map((item) => item.to)
      );
      expect(hrefs).toEqual([...new Set(hrefs)]);
      expect(hrefs).not.toContain("/learn/about");
      expect(hrefs).not.toContain("/learn/journal");
      expect(hrefs).not.toContain("/product");
      expect(hrefs).not.toContain("/backtest");
      expect(hrefs).not.toContain("/status");
    }
    const learn = MORE_SECTIONS.find((section) => section.title === "Learn");
    expect(learn?.items.map((item) => item.to)).toEqual([
      "/welcome",
      "/learn/how-it-works",
      "/learn/glossary",
      "/learn/statistics",
      "/learn/onboarding",
    ]);
    expect(learn?.items.find((item) => item.to === "/welcome")?.description).toMatch(
      /Three short screens/
    );
  });

  it("exports four-item default and live bars with Backtest before More", () => {
    expect(NAV_ITEMS.map((item) => item.label)).toEqual([
      "Deals",
      "Settings",
      "Backtest",
      "More",
    ]);
    expect(LIVE_NAV_ITEMS.map((item) => item.label)).toEqual([
      "Deals",
      "Auto",
      "Backtest",
      "More",
    ]);
  });
});
