import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ME_PREFERENCES_QUERY_KEY } from "../../hooks/useMePreferences";
import {
  DISPLAY_ALERTS_PATH,
  FEES_VENUES_PATH,
  SHARED_DEFAULTS_PATH,
} from "../../lib/navigation";
import MorePage from "./MorePage";

describe("MorePage", () => {
  it("lists Getting started then For experts, and keeps menu pages off More", () => {
    render(
      <MemoryRouter>
        <MorePage />
      </MemoryRouter>
    );

    const regions = screen.getAllByRole("region").map((el) => el.getAttribute("aria-label"));
    expect(regions).toEqual(["Getting started", "For experts"]);

    const started = screen.getByRole("region", { name: "Getting started" });
    expect(Array.from(started.querySelectorAll("a")).map((a) => a.getAttribute("href"))).toEqual([
      "/welcome",
      "/learn/how-it-works",
      DISPLAY_ALERTS_PATH,
    ]);

    const experts = screen.getByRole("region", { name: "For experts" });
    const hrefs = Array.from(experts.querySelectorAll("a")).map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual([
      "/learn/statistics",
      FEES_VENUES_PATH,
      "/learn/onboarding",
      SHARED_DEFAULTS_PATH,
      "/execution/preflight",
      "/operations",
    ]);
    expect(screen.queryByRole("region", { name: "Tools" })).toBeNull();
    expect(screen.queryByRole("region", { name: "Settings" })).toBeNull();
    expect(screen.queryByRole("link", { name: /Full config|^Screener/ })).toBeNull();
    expect(screen.getByRole("link", { name: /^Display & alerts/ }).getAttribute("href")).toBe(
      DISPLAY_ALERTS_PATH
    );
    expect(screen.getByRole("link", { name: /^Shared defaults/ }).getAttribute("href")).toBe(
      SHARED_DEFAULTS_PATH
    );
    expect(screen.getByRole("link", { name: /^Fees & venues/ }).getAttribute("href")).toBe(
      FEES_VENUES_PATH
    );
    expect(screen.queryByRole("link", { name: /Deal readiness/ })).toBeNull();
    expect(screen.queryByRole("link", { name: /^Health/ })).toBeNull();
    expect(screen.queryByRole("link", { name: /^Backtest/ })).toBeNull();
    expect(screen.queryByRole("link", { name: /My open deals/ })).toBeNull();
    expect(screen.queryByRole("link", { name: /^Auto/ })).toBeNull();
    for (const label of ["Style", "Notifications", "Hidden deals", "Language"] as const) {
      expect(screen.queryByRole("link", { name: new RegExp(`^${label}$`) })).toBeNull();
    }
    expect(screen.getByRole("link", { name: /Getting started/ }).textContent).toMatch(
      /Three short screens/
    );
    expect(screen.queryByRole("link", { name: /Daily history|Journal|About the app/i })).toBeNull();
    const check = screen.getByRole("link", { name: /^Check connection/ });
    expect(check.getAttribute("href")).toBe("/learn/onboarding");
    expect(check.textContent).toContain("Confirm this device can reach the app and the exchanges.");
  });

  it("keeps the same More rows when live entry can be armed", () => {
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
      can_arm_live_entry: true,
      updated_at: null,
    });
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <MorePage />
        </MemoryRouter>
      </QueryClientProvider>
    );
    const experts = screen.getByRole("region", { name: "For experts" });
    const hrefs = Array.from(experts.querySelectorAll("a")).map((a) => a.getAttribute("href"));
    expect(hrefs).not.toContain("/automation");
    expect(hrefs).not.toContain("/backtest");
    expect(hrefs).toContain("/learn/statistics");
    expect(hrefs).not.toContain("/config");
    expect(hrefs).not.toContain("/status");
  });
});
