import { expect, test } from "@playwright/test";
import { mockApi } from "./fixtures/mockApi";
import { LIVE_PRIMARY_NAV_LABELS, PRIMARY_NAV_LABELS, primaryNav } from "./fixtures/selectors";

test.describe("Nav restructure screenshots", () => {
  test("capture default bottom nav and More", async ({ page }, testInfo) => {
    await mockApi(page);
    await page.setViewportSize({ width: 390, height: 844 });

    await page.goto("/");
    await expect(primaryNav(page)).toBeVisible();
    await expect
      .poll(async () => primaryNav(page).getByRole("link").allTextContents())
      .toEqual([...PRIMARY_NAV_LABELS]);
    await page.screenshot({
      path: testInfo.outputPath("nav-bottom-after.png"),
      fullPage: false,
    });

    await page.goto("/more");
    await expect(page.getByRole("heading", { level: 1, name: "More" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Getting started" })).toBeVisible();
    await expect(page.getByRole("region", { name: "For experts" })).toBeVisible();
    const main = page.getByRole("main");
    await expect(main.getByRole("link", { name: /Results so far/i })).toHaveCount(0);
    await expect(main.getByRole("link", { name: /^Stats$/i })).toHaveCount(0);
    await page.screenshot({
      path: testInfo.outputPath("nav-more-after.png"),
      fullPage: true,
    });

    await page.goto("/learn/statistics");
    await expect(primaryNav(page).getByRole("link", { name: "More" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    await page.screenshot({
      path: testInfo.outputPath("nav-stats-active.png"),
      fullPage: false,
    });
  });

  test("capture live bottom nav", async ({ page }, testInfo) => {
    await mockApi(page, { canArmLiveEntry: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(primaryNav(page).getByRole("link", { name: "Auto", exact: true })).toBeVisible();
    await expect
      .poll(async () => primaryNav(page).getByRole("link").allTextContents())
      .toEqual([...LIVE_PRIMARY_NAV_LABELS]);
    await page.screenshot({
      path: testInfo.outputPath("nav-bottom-live-after.png"),
      fullPage: false,
    });
  });
});
