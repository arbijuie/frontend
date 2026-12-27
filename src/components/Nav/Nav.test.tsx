import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Nav from "./Nav";
import { ME_PREFERENCES_QUERY_KEY } from "../../hooks/useMePreferences";
import { NAV_ITEMS } from "../../lib/navigation";

function renderNav(initialPath: string) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Nav />
    </MemoryRouter>
  );
}

function renderNavWithLiveEntry(initialPath: string, canArmLiveEntry: boolean) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  queryClient.setQueryData(ME_PREFERENCES_QUERY_KEY, {
    selected_preset: null,
    runbook_overrides: {},
    effective_runbook_values: {},
    runbook_config_fields: [],
    runbook_presets: {},
    tutorial: {
      welcome_hint_dismissed: false,
      welcome_completed: true,
      onboarding_completed: false,
    },
    hidden_deals: [],
    can_arm_live_entry: canArmLiveEntry,
    updated_at: null,
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialPath]}>
        <Nav />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe("Nav", () => {
  it("renders the locked trader menu with unique routes", () => {
    renderNav("/");
    const nav = screen.getByRole("navigation", { name: "Primary" });
    const links = Array.from(nav.querySelectorAll("a"));

    expect(links.map((link) => link.textContent)).toEqual([
      "Deals",
      "Backtest",
      "Open deals",
      "Auto",
      "More",
    ]);
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/",
      "/backtest",
      "/positions",
      "/automation",
      "/more",
    ]);
    expect(screen.getByRole("link", { name: "My open deals" })).toBeTruthy();
    expect(links.some((link) => link.getAttribute("href") === "/status")).toBe(false);
    expect(links.some((link) => link.getAttribute("href") === "/settings")).toBe(false);
    expect(new Set(NAV_ITEMS.map((item) => item.to)).size).toBe(NAV_ITEMS.length);
  });

  it("keeps Auto on the bar even when live entry is not allowed", () => {
    renderNavWithLiveEntry("/", false);
    const nav = screen.getByRole("navigation", { name: "Primary" });
    const links = Array.from(nav.querySelectorAll("a"));
    expect(links.map((link) => link.textContent)).toEqual([
      "Deals",
      "Backtest",
      "Open deals",
      "Auto",
      "More",
    ]);
  });

  it.each([
    ["Deals", "/"],
    ["Backtest", "/backtest"],
    ["My open deals", "/positions"],
    ["Auto", "/automation"],
    ["More", "/more"],
  ])("marks only %s as the current page on %s", (label, path) => {
    renderNav(path);
    const current = screen
      .getAllByRole("link")
      .filter((link) => link.getAttribute("aria-current") === "page");
    expect(current).toHaveLength(1);
    expect(current[0].getAttribute("aria-label") ?? current[0].textContent).toContain(
      label === "My open deals" ? "My open deals" : label
    );
  });

  it("does not mark Deals active on nested unknown paths", () => {
    renderNav("/does-not-exist");
    const current = screen
      .getAllByRole("link")
      .filter((link) => link.getAttribute("aria-current") === "page");
    expect(current).toHaveLength(0);
  });

  it("exposes links in tab order and hides decorative icons from assistive tech", () => {
    renderNav("/");
    const links = screen.getAllByRole("link");
    for (const link of links) {
      expect(link.tabIndex).toBe(0);
      expect(link.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    }
  });

  it("keeps More highlighted on Statistics and Learn pages", () => {
    render(
      <MemoryRouter initialEntries={["/learn/statistics"]}>
        <Nav />
      </MemoryRouter>
    );
    expect(screen.getByRole("link", { name: "More" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "Deals" }).getAttribute("aria-current")).toBeNull();
  });

  it("keeps More highlighted on a Learn page", () => {
    render(
      <MemoryRouter initialEntries={["/learn/how-it-works"]}>
        <Nav />
      </MemoryRouter>
    );
    expect(screen.getByRole("link", { name: "More" }).getAttribute("aria-current")).toBe("page");
  });

  it("marks Backtest active on /backtest and leaves More inactive", () => {
    renderNav("/backtest");
    expect(screen.getByRole("link", { name: "Backtest" }).getAttribute("aria-current")).toBe(
      "page"
    );
    expect(screen.getByRole("link", { name: "More" }).getAttribute("aria-current")).toBeNull();
  });

  it("keeps More highlighted on /settings", () => {
    renderNav("/settings");
    expect(screen.getByRole("link", { name: "More" }).getAttribute("aria-current")).toBe("page");
  });
});
