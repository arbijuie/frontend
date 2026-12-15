import { describe, expect, it } from "vitest";
import {
  getMoreSections,
  getNavItems,
  LIVE_NAV_ITEMS,
  MORE_SECTIONS,
  NAV_ITEMS,
} from "./navigation";

describe("navigation registry (ARB-254)", () => {
  it.each([
    {
      canArmLiveEntry: false,
      bar: ["Deals", "Health", "Settings", "Backtest", "More"],
      hrefs: ["/", "/status", "/settings", "/backtest", "/more"],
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
      bar: ["Deals", "Auto", "Health", "Backtest", "More"],
      hrefs: ["/", "/automation", "/status", "/backtest", "/more"],
      moreTitles: ["Settings", "Learn", "For experts"],
      expertHrefs: ["/config", "/positions", "/execution/preflight", "/operations"],
    },
  ])(
    "maps canArmLiveEntry=$canArmLiveEntry to the chrome matrix",
    ({ canArmLiveEntry, bar, hrefs, moreTitles, expertHrefs }) => {
      const nav = getNavItems(canArmLiveEntry);
      expect(nav.map((item) => item.label)).toEqual(bar);
      expect(nav.map((item) => item.to)).toEqual(hrefs);

      const more = getMoreSections(canArmLiveEntry);
      expect(more.map((section) => section.title)).toEqual(moreTitles);

      const experts = more.find((section) => section.title === "For experts");
      expect(experts?.items.map((item) => item.to)).toEqual(expertHrefs);
      expect(experts?.items.some((item) => item.to === "/backtest")).toBe(false);

      const settings = more.find((section) => section.title === "Settings");
      if (canArmLiveEntry) {
        expect(settings?.items.map((item) => item.to)).toEqual(["/settings"]);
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
  });

  it("exports five-item default and live bars with Backtest before More", () => {
    expect(NAV_ITEMS.map((item) => item.label)).toEqual([
      "Deals",
      "Health",
      "Settings",
      "Backtest",
      "More",
    ]);
    expect(LIVE_NAV_ITEMS.map((item) => item.label)).toEqual([
      "Deals",
      "Auto",
      "Health",
      "Backtest",
      "More",
    ]);
  });
});
