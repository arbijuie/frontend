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
  it("renders all sections in workflow order with unique routes", () => {
    renderNav("/");
    const nav = screen.getByRole("navigation", { name: "Primary" });
    const links = Array.from(nav.querySelectorAll("a"));

    expect(links.map((link) => link.textContent)).toEqual([
      "Deals",
      "Stats",
      "Backtest",
      "More",
    ]);
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/",
      "/learn/statistics",
      "/backtest",
      "/more",
    ]);
    expect(links.some((link) => link.getAttribute("href") === "/status")).toBe(false);
    expect(links.some((link) => link.getAttribute("href") === "/settings")).toBe(false);
    expect(new Set(NAV_ITEMS.map((item) => item.to)).size).toBe(NAV_ITEMS.length);
  });

  it("adds Auto before Stats in the live menu and keeps Backtest before More", () => {
    renderNavWithLiveEntry("/settings", true);
    const nav = screen.getByRole("navigation", { name: "Primary" });
    const links = Array.from(nav.querySelectorAll("a"));

    expect(links.map((link) => link.textContent)).toEqual([
      "Deals",
      "Auto",
      "Stats",
      "Backtest",
      "More",
    ]);
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/",
      "/automation",
      "/learn/statistics",
      "/backtest",
      "/more",
    ]);
    // Settings is reached via More, so More stays highlighted on /settings.
    expect(screen.getByRole("link", { name: "More" }).getAttribute("aria-current")).toBe("page");
  });

  it("keeps Stats tab when live entry is not allowed", () => {
    renderNavWithLiveEntry("/", false);
    const nav = screen.getByRole("navigation", { name: "Primary" });
    const links = Array.from(nav.querySelectorAll("a"));

    expect(links.map((link) => link.textContent)).toEqual([
      "Deals",
      "Stats",
      "Backtest",
      "More",
    ]);
  });

  it.each(NAV_ITEMS.map((item) => [item.label, item.to]))(
    "marks only %s as the current page on %s",
    (label, path) => {
      renderNav(path);
      const current = screen
        .getAllByRole("link")
        .filter((link) => link.getAttribute("aria-current") === "page");
      expect(current).toHaveLength(1);
      expect(current[0].textContent).toContain(label);
    }
  );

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

  it("marks Stats active on Statistics and leaves More inactive", () => {
    render(
      <MemoryRouter initialEntries={["/learn/statistics"]}>
        <Nav />
      </MemoryRouter>
    );
    expect(screen.getByRole("link", { name: "Stats" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "More" }).getAttribute("aria-current")).toBeNull();
    expect(screen.getByRole("link", { name: "Deals" }).getAttribute("aria-current")).toBeNull();
  });

  it("keeps More highlighted on a Learn page that is not Stats", () => {
    render(
      <MemoryRouter initialEntries={["/learn/how-it-works"]}>
        <Nav />
      </MemoryRouter>
    );
    expect(screen.getByRole("link", { name: "More" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "Stats" }).getAttribute("aria-current")).toBeNull();
  });

  it("marks Backtest active on /backtest and leaves More inactive", () => {
    renderNav("/backtest");
    expect(screen.getByRole("link", { name: "Backtest" }).getAttribute("aria-current")).toBe(
      "page"
    );
    expect(screen.getByRole("link", { name: "More" }).getAttribute("aria-current")).toBeNull();
  });
});
