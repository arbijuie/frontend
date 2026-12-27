import { expect, test, type Page } from "@playwright/test";
import { mockApi } from "./fixtures/mockApi";

// Supported viewport targets (issues #202 and #378): phone 390px and tablet 768px.
// Desktop widths are covered by every other spec through the chromium-desktop project.
const VIEWPORTS = [
  { name: "phone", width: 390, height: 844 },
  { name: "tablet", width: 768, height: 1024 },
] as const;

interface PageCase {
  path: string;
  heading: string;
  ready?: (page: Page) => Promise<void>;
}

const PAGES: PageCase[] = [
  {
    path: "/",
    heading: "Deals",
    ready: async (page) => {
      await expect(page.getByText("AERO").first()).toBeVisible();
    },
  },
  {
    path: "/status",
    heading: "Deals",
    ready: async (page) => {
      await expect(page.getByRole("heading", { name: "Can I trust this list?" })).toBeVisible();
    },
  },
  {
    path: "/settings/display-alerts",
    heading: "Display & alerts",
    ready: async (page) => {
      await expect(page.getByRole("heading", { name: "Style" })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Notifications" })).toBeVisible();
    },
  },
  {
    path: "/backtest",
    heading: "Backtest",
    ready: async (page) => {
      await expect(page.getByText("Total Snapshots")).toBeVisible();
    },
  },
  { path: "/execution/preflight", heading: "Execution readiness" },
  {
    path: "/automation",
    heading: "Auto-trading",
    // Expand decision-log Tabs to confirm the tab strip never introduces horizontal overflow.
    ready: async (page) => {
      await page.getByText("Entry and exit decision logs").click();
      await expect(page.getByRole("tablist", { name: "Decision kind" })).toBeVisible();
    },
  },
  {
    path: "/operations",
    heading: "Operations",
    ready: async (page) => {
      await expect(page.getByRole("table", { name: "Execution attempts" })).toBeVisible();
    },
  },
  { path: "/learn/about", heading: "How it works" },
  { path: "/learn/how-it-works", heading: "How it works" },
  { path: "/learn/statistics", heading: "Statistics" },
  { path: "/learn/journal", heading: "Daily history" },
  { path: "/learn/onboarding", heading: "Check connection" },
];

interface Overflow {
  element: string;
  left: number;
  right: number;
}

/**
 * Elements whose box leaves the viewport horizontally. Content inside its own horizontal
 * scroll or clip container (wide tables, tab strips) is allowed to be wider than the page.
 */
async function findHorizontalOverflow(page: Page): Promise<{
  scrollWidth: number;
  viewportWidth: number;
  offenders: Overflow[];
}> {
  return page.evaluate(() => {
    const viewportWidth = document.documentElement.clientWidth;
    const clipsX = (element: Element) => {
      const overflowX = getComputedStyle(element).overflowX;
      return overflowX !== "visible";
    };
    const insideClipContainer = (element: Element) => {
      for (let node = element.parentElement; node && node !== document.body;) {
        if (clipsX(node)) return true;
        node = node.parentElement;
      }
      return false;
    };
    const describe = (element: Element) => {
      const id = element.id ? `#${element.id}` : "";
      const classes = [...element.classList].map((name) => `.${name}`).join("");
      const text = (element.textContent ?? "").trim().slice(0, 40);
      return `${element.tagName.toLowerCase()}${id}${classes} "${text}"`;
    };

    const offenders: Overflow[] = [];
    for (const element of document.body.querySelectorAll("*")) {
      const style = getComputedStyle(element);
      if (style.display === "none" || style.visibility === "hidden") continue;
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      if (rect.right <= viewportWidth + 1 && rect.left >= -1) continue;
      if (insideClipContainer(element)) continue;
      offenders.push({
        element: describe(element),
        left: Math.round(rect.left),
        right: Math.round(rect.right),
      });
    }

    return {
      scrollWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
      viewportWidth,
      offenders: offenders.slice(0, 10),
    };
  });
}

test.describe("Responsive layout", () => {
  // Each test sets its own viewport, so one browser project is enough.
  test.beforeEach(async ({ page }, testInfo) => {
    test.skip(
      testInfo.project.name !== "chromium-desktop",
      "viewports are set explicitly; run once"
    );
    await mockApi(page);
  });

  for (const viewport of VIEWPORTS) {
    test.describe(`${viewport.name} ${viewport.width}px`, () => {
      test.use({ viewport: { width: viewport.width, height: viewport.height } });

      for (const { path, heading, ready } of PAGES) {
        test(`${path}: no horizontal overflow and navigation within reach`, async ({ page }) => {
          await page.goto(path);
          await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
          await ready?.(page);

          const result = await findHorizontalOverflow(page);
          expect(result.offenders, `elements wider than ${viewport.width}px`).toEqual([]);
          expect(result.scrollWidth).toBeLessThanOrEqual(result.viewportWidth);

          // Former Health address scrolls the trust block into view. Other pages keep the
          // page title on screen. The bottom navigation stays reachable without scrolling.
          if (path === "/status") {
            await expect(
              page.getByRole("heading", { name: "Can I trust this list?" })
            ).toBeInViewport();
          } else {
            await expect(page.getByRole("heading", { level: 1, name: heading })).toBeInViewport();
          }
          const nav = page.getByRole("navigation", { name: "Primary" });
          await expect(nav).toBeInViewport();
          for (const link of await nav.getByRole("link").all()) {
            await expect(link).toBeInViewport();
          }
        });
      }

      test("Opportunities: ready deals and expert filters disclosure are above the fold", async ({
        page,
      }) => {
        await page.goto("/");
        await expect(page.getByRole("group", { name: "Filter deals by status" })).toBeVisible();
        await expect(page.getByRole("heading", { name: "Can I trust this list?" })).toBeVisible();
        const summary = page.getByText("For experts: system numbers and controls");
        await expect(summary).toBeVisible();
        await summary.click();
        await expect(page.getByLabel("Filter deals by strategy")).toBeVisible();
        await expect(page.getByRole("group", { name: "Filter deals by status" })).toBeVisible();
      });
    });
  }
});
