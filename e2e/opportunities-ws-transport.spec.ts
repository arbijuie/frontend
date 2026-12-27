import { expect, test } from "@playwright/test";

// The app adds `?status_frames=1`.
const WS_URL = /^ws:\/\/127\.0\.0\.1:8000\/ws\/opportunities(\?|$)/;

const emptySnapshot = {
  count: 0,
  ready_count: 0,
  updated_at: "2026-01-01T00:00:00Z",
  opportunities: [],
};

async function mockOpportunitiesRest(page: import("@playwright/test").Page) {
  await page.route("http://127.0.0.1:8000/opportunities**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(emptySnapshot),
    });
  });
}

async function openDealsExperts(page: import("@playwright/test").Page) {
  const summary = page.getByText("For experts: system numbers and controls");
  await expect(summary).toBeVisible();
  await summary.click();
}

test.describe("Opportunities WS transport", () => {
  test("shows live (WS) once the socket connects and pushes a frame", async ({ page }) => {
    await mockOpportunitiesRest(page);

    await page.routeWebSocket(WS_URL, (ws) => {
      ws.send(JSON.stringify(emptySnapshot));
    });

    await page.goto("/");
    await openDealsExperts(page);

    await expect(page.getByText("live (WS)")).toBeVisible();
  });

  test("says the server is starting, then goes live on the same socket", async ({ page }) => {
    let sockets = 0;
    let finishFirstPoll = () => {};

    await page.route("http://127.0.0.1:8000/opportunities**", (route) =>
      route.fulfill({ json: { ...emptySnapshot, updated_at: null } })
    );
    await page.routeWebSocket(WS_URL, (ws) => {
      sockets += 1;
      ws.send(JSON.stringify({ type: "status", status: "starting" }));
      finishFirstPoll = () => ws.send(JSON.stringify(emptySnapshot));
    });

    await page.goto("/");

    await expect(page.getByText("Server is starting", { exact: true })).toBeVisible();
    await openDealsExperts(page);
    await expect(page.getByText("server is starting...")).toBeVisible();
    // The dev server mounts twice (StrictMode), so compare instead of expecting one socket.
    const socketsWhileStarting = sockets;

    finishFirstPoll();

    await expect(page.getByText("live (WS)")).toBeVisible();
    await expect(page.getByText("No deals ready yet")).toBeVisible();
    expect(sockets).toBe(socketsWhileStarting);
  });

  test("shows reconnecting state when the socket closes", async ({ page }) => {
    await mockOpportunitiesRest(page);

    await page.routeWebSocket(WS_URL, (ws) => {
      ws.send(JSON.stringify(emptySnapshot));
      ws.close();
    });

    await page.goto("/");
    await openDealsExperts(page);

    await expect(page.getByText(/reconnecting transport/i)).toBeVisible();
  });

  test("manual refresh still works while WS is connected", async ({ page }) => {
    await mockOpportunitiesRest(page);

    await page.routeWebSocket(WS_URL, (ws) => {
      ws.send(JSON.stringify(emptySnapshot));
    });

    await page.goto("/");
    await openDealsExperts(page);

    await expect(page.getByText("live (WS)")).toBeVisible();

    await page.getByRole("button", { name: /refresh opportunities/i }).click();

    await expect(page.getByText("live (WS)")).toBeVisible();
  });

  test("eventually falls back to polling after repeated connection failures", async ({ page }) => {
    test.setTimeout(45_000);

    await mockOpportunitiesRest(page);

    await page.routeWebSocket(WS_URL, (ws) => {
      ws.close();
    });

    await page.goto("/");
    await openDealsExperts(page);

    await expect(page.getByText("polling fallback", { exact: true })).toBeVisible({
      timeout: 40_000,
    });
  });

  test("manual refresh triggers a REST call", async ({ page }) => {
    let restCallCount = 0;

    await page.route("http://127.0.0.1:8000/opportunities**", async (route) => {
      restCallCount += 1;

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(emptySnapshot),
      });
    });

    await page.routeWebSocket(WS_URL, (ws) => {
      ws.send(JSON.stringify(emptySnapshot));
    });

    await page.goto("/");
    await openDealsExperts(page);

    await expect(page.getByText("live (WS)")).toBeVisible();

    const callsBefore = restCallCount;

    await page.getByRole("button", { name: /refresh opportunities/i }).click();

    await expect.poll(() => restCallCount).toBeGreaterThan(callsBefore);
  });
});
