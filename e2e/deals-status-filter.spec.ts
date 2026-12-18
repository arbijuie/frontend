import { expect, test } from "@playwright/test";
import { mockApi } from "./fixtures/mockApi";

test.describe("Deals status filter", () => {
  test("switches Watching → Ready → Blocked on the main Deals page", async ({ page }) => {
    await mockApi(page);
    await page.goto("/");

    const watching = page.getByRole("button", { name: /Show watching deals/i });
    const ready = page.getByRole("button", { name: /Show ready deals/i });
    const blocked = page.getByRole("button", { name: /Show blocked deals/i });

    await expect(watching).toBeVisible();
    await watching.click();
    await expect(watching).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(/\?status=watching/);

    await ready.click();
    await expect(ready).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(/\?status=ready/);
    await expect(watching).toHaveAttribute("aria-pressed", "false");

    await blocked.click();
    await expect(blocked).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(/\?status=blocked/);
    await expect(ready).toHaveAttribute("aria-pressed", "false");
  });
});
