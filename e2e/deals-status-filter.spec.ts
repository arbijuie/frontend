import { expect, test } from "@playwright/test";
import { mockApi } from "./fixtures/mockApi";

test.describe("Deals status filter", () => {
  test("switches On watch → Ready → Blocked on the main Deals page", async ({ page }) => {
    await mockApi(page);
    await page.goto("/");

    const watching = page.getByRole("button", { name: /Show on watch deals/i });
    const ready = page.getByRole("button", { name: /Show ready deals/i });
    const blocked = page.getByRole("button", { name: /Show blocked deals/i });
    const all = page.getByRole("button", { name: /Show all deals/i });

    await expect(watching).toBeVisible();
    await watching.click();
    await expect(watching).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(/\?status=watching/);
    await expect(page.getByText("On watch").first()).toBeVisible();
    await expect(page.getByRole("button", { name: /on watch column/i })).toHaveCount(0);

    await ready.click();
    await expect(ready).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(/\?status=ready/);
    await expect(watching).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByText("Ready").first()).toBeVisible();
    await expect(page.getByRole("button", { name: /on watch column/i })).toHaveCount(0);

    await blocked.click();
    await expect(blocked).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(/\?status=blocked/);
    await expect(ready).toHaveAttribute("aria-pressed", "false");
    const blockedPairs = page.getByRole("region", { name: "Blocked pairs" });
    await expect(blockedPairs.getByRole("heading", { name: "Blocked pairs" })).toBeInViewport();
    await expect(blockedPairs.getByRole("article").first()).toBeInViewport();
    await expect(page.getByText("Blocked pairs stay under For experts")).toBeVisible();
    await expect(page.getByRole("button", { name: /on watch column/i })).toHaveCount(0);

    await all.click();
    await expect(all).toHaveAttribute("aria-pressed", "true");
    await expect(page).not.toHaveURL(/status=/);
  });
});
