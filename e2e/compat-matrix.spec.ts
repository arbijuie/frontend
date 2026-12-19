import { expect, test, type Page } from "@playwright/test";
import { mockApi } from "./fixtures/mockApi";
import { NAV_ITEMS } from "../src/lib/navigation";
import { LIVE_PRIMARY_NAV_LABELS, PRIMARY_NAV_LABELS } from "./fixtures/selectors";

// Compatibility matrix (issue #308). Every screen lives under the operator layout, so the
// bottom menu is always there. Routes come from the navigation registry.
const API = "http://127.0.0.1:8000";

const LEARN_PATHS = [
  { path: "/learn/about", name: "About", activeNav: "More" as const },
  { path: "/learn/how-it-works", name: "How it works", activeNav: "More" as const },
  { path: "/learn/glossary", name: "Glossary", activeNav: "More" as const },
  { path: "/learn/statistics", name: "Statistics", activeNav: "Stats" as const },
  { path: "/learn/journal", name: "Daily history", activeNav: "More" as const },
  { path: "/learn/onboarding", name: "Check connection", activeNav: "More" as const },
];

function recordApiCalls(page: Page): string[] {
  const calls: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.origin === API) calls.push(`${request.method()} ${url.pathname}`);
  });
  return calls;
}

async function expectOperatorLayout(page: Page) {
  await expect(page.getByRole("navigation", { name: "Primary" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Public" })).toHaveCount(0);
  await expect(page.getByRole("main")).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
}

test.describe("Compatibility matrix: bottom menu pages", () => {
  test("default primary bar matches canon labels and omits Health", async ({ page }) => {
    await mockApi(page);
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Primary" });
    const labels = await nav.getByRole("link").allTextContents();
    expect(labels).toEqual([...PRIMARY_NAV_LABELS]);
    await expect(nav.getByRole("link", { name: "Health", exact: true })).toHaveCount(0);
  });

  for (const { to, label } of NAV_ITEMS) {
    test(`${to} renders in the operator layout`, async ({ page }) => {
      const calls = recordApiCalls(page);
      await mockApi(page);
      await page.goto(to);

      await expectOperatorLayout(page);
      const link = page
        .getByRole("navigation", { name: "Primary" })
        .getByRole("link", { name: label, exact: true });
      await expect(link).toHaveAttribute("aria-current", "page");
      await expect(page).toHaveTitle(new RegExp(`· Arbijuie$`));

      await page.waitForLoadState("networkidle");
      // Stats is the public projections page; other primary tabs stay off /public/*.
      const publicCalls = calls.filter((call) => call.includes("/public/"));
      if (to === "/learn/statistics") {
        expect(publicCalls.length).toBeGreaterThan(0);
      } else {
        expect(publicCalls).toEqual([]);
      }
    });
  }

  test("unknown paths fall back to Not Found inside the operator layout", async ({ page }) => {
    await mockApi(page);
    for (const path of ["/does-not-exist", "/statistics/extra", "/public/status"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
      await expectOperatorLayout(page);
    }
  });
});

test.describe("Compatibility matrix: learn pages", () => {
  for (const { path, name, activeNav } of LEARN_PATHS) {
    test(`${path} renders in the operator layout`, async ({ page }) => {
      await mockApi(page);
      await page.goto(path);

      await expectOperatorLayout(page);
      await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
      await expect(
        page
          .getByRole("navigation", { name: "Primary" })
          .getByRole("link", { name: activeNav, exact: true })
      ).toHaveAttribute("aria-current", "page");
    });
  }
});

test.describe("Compatibility matrix: moving between pages", () => {
  test("history navigation restores each page", async ({ page }) => {
    await mockApi(page);
    const learnPath = LEARN_PATHS[0].path;
    const operatorPath = NAV_ITEMS[1].to;

    await page.goto(learnPath);
    await expectOperatorLayout(page);

    await page.goto(operatorPath);
    await expectOperatorLayout(page);

    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`${learnPath}$`));
    await expectOperatorLayout(page);

    await page.goForward();
    await expect(page).toHaveURL(new RegExp(`${operatorPath}$`));
    await expectOperatorLayout(page);
  });

  test("deep links survive a reload", async ({ page }) => {
    await mockApi(page);
    for (const path of [
      NAV_ITEMS[NAV_ITEMS.length - 1].to,
      LEARN_PATHS[LEARN_PATHS.length - 1].path,
    ]) {
      await page.goto(path);
      await page.reload();
      await expectOperatorLayout(page);
    }
  });
});

test.describe("Compatibility matrix: UX capabilities (#875, #876, #878)", () => {
  test("adds Auto to the bar when live entry is allowed for this user (#878)", async ({
    page,
  }) => {
    await mockApi(page, { canArmLiveEntry: true });
    await page.goto("/");

    const nav = page.getByRole("navigation", { name: "Primary" });
    // Wait for preferences before reading labels — Nav starts on the default bar.
    await expect(nav.getByRole("link", { name: "Auto", exact: true })).toBeVisible();
    await expect
      .poll(async () => nav.getByRole("link").allTextContents())
      .toEqual([...LIVE_PRIMARY_NAV_LABELS]);
    await expect(nav.getByRole("link", { name: "Settings", exact: true })).toHaveCount(0);
    await expect(nav.getByRole("link", { name: "Stats", exact: true })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Health", exact: true })).toHaveCount(0);

    await page.goto("/more");
    const settings = page.getByRole("region", { name: "Settings" });
    // Three Settings rows after preset consolidation (Style lives under Display & alerts).
    await expect(settings.getByRole("link")).toHaveCount(3);
    await expect(settings.getByRole("link", { name: /^Display & alerts/ })).toHaveAttribute(
      "href",
      "/settings/display-alerts"
    );
    await expect(settings.getByRole("link", { name: /^Fees & venues/ })).toHaveAttribute(
      "href",
      "/settings/fees-venues"
    );
    await expect(settings.getByRole("link", { name: /^Shared defaults/ })).toHaveAttribute(
      "href",
      "/settings/shared-defaults"
    );
    await expect(settings.locator('a[href*="#"]')).toHaveCount(0);
    await expect(settings.getByRole("link", { name: /^Screener/ })).toHaveCount(0);
    for (const label of [
      "Style",
      "Notifications",
      "Hidden deals",
      "Deal readiness filters",
      "Sizing & capital",
      "Risk & safety",
      "Strategy tuning",
    ] as const) {
      await expect(settings.getByRole("link", { name: label, exact: true })).toHaveCount(0);
    }
    const tools = page.getByRole("region", { name: "Tools" });
    await expect(tools.getByRole("link", { name: /^Auto/ })).toHaveCount(0);
    await expect(tools.getByRole("link", { name: /^Backtest/ })).toHaveCount(0);
    await expect(tools.getByRole("link", { name: /^Stats|^Statistics|Results so far/i })).toHaveCount(
      0
    );
    await expect(tools.getByRole("link", { name: /^Health/ })).toHaveAttribute("href", "/status");
    await expect(tools.getByRole("link", { name: /Full config/ })).toHaveCount(0);
    await expect(page.getByRole("region", { name: "For experts" })).toHaveCount(0);
    await expect(tools.getByRole("link", { name: /^Operations/ })).toHaveAttribute(
      "href",
      "/operations"
    );
  });

  test("hides a deal from Deals and restores it from Settings (#876)", async ({ page }) => {
    await mockApi(page);
    await page.goto("/deals/AERO/hyperliquid/lighter");

    await page.getByRole("button", { name: "Hide this deal" }).click();
    await expect(page.getByText("This deal is hidden from your Deals list.")).toBeVisible();

    await page.getByRole("link", { name: "Manage hidden deals" }).first().click();
    await expect(page).toHaveURL(/\/settings\/display-alerts#hidden-deals$/);
    const hiddenSection = page.getByRole("region", { name: "Hidden deals" });
    await expect(hiddenSection.getByText("AERO")).toBeVisible();

    await hiddenSection
      .getByRole("button", { name: "Unhide AERO (hyperliquid to lighter)" })
      .click();
    await expect(hiddenSection.getByText("No hidden deals.")).toBeVisible();
  });

  test("toggles Telegram deal-ready notifications in Settings when available (#875)", async ({
    page,
  }) => {
    await mockApi(page, { telegramAlertsAvailable: true });
    await page.route("https://telegram.org/js/telegram-web-app.js", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/javascript",
        body: 'window.Telegram = { WebApp: { initData: "user=%7B%22id%22%3A42%7D" } };',
      })
    );
    await page.goto("/settings/display-alerts");
    const toggle = page.getByRole("switch", { name: "Tell me when a deal is ready" });
    await expect(toggle).toBeVisible();
    await expect(toggle).not.toBeChecked();

    await toggle.click();
    await expect(toggle).toBeChecked();
  });
});
