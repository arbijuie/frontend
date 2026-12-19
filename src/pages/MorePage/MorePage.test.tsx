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

const SETTINGS_GROUP_PATHS = [DISPLAY_ALERTS_PATH, FEES_VENUES_PATH, SHARED_DEFAULTS_PATH];

describe("MorePage", () => {
  it("keeps Learn first, three Settings rows, and Tools with Health + Operations", () => {
    render(
      <MemoryRouter>
        <MorePage />
      </MemoryRouter>
    );

    const regions = screen.getAllByRole("region").map((el) => el.getAttribute("aria-label"));
    expect(regions).toEqual(["Learn", "Settings", "Tools"]);

    const settings = screen.getByRole("region", { name: "Settings" });
    expect(Array.from(settings.querySelectorAll("a")).map((a) => a.getAttribute("href"))).toEqual(
      SETTINGS_GROUP_PATHS
    );

    const tools = screen.getByRole("region", { name: "Tools" });
    const hrefs = Array.from(tools.querySelectorAll("a")).map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual([
      "/status",
      "/automation",
      "/positions",
      "/execution/preflight",
      "/operations",
    ]);
    expect(screen.queryByRole("region", { name: "For experts" })).toBeNull();
    expect(screen.queryByRole("link", { name: /Full config|^Screener/ })).toBeNull();
    expect(screen.getByRole("link", { name: /^Display & alerts/ }).getAttribute("href")).toBe(
      DISPLAY_ALERTS_PATH
    );
    expect(screen.getByRole("link", { name: /^Shared defaults/ }).getAttribute("href")).toBe(
      SHARED_DEFAULTS_PATH
    );
    expect(screen.queryByRole("link", { name: /Deal readiness/ })).toBeNull();
    expect(screen.queryByRole("link", { name: /Sizing & capital/ })).toBeNull();
    expect(screen.queryByRole("link", { name: /Risk & safety/ })).toBeNull();
    expect(screen.queryByRole("link", { name: /Strategy tuning/ })).toBeNull();
    expect(screen.getByRole("link", { name: /^Operations/ }).getAttribute("href")).toBe(
      "/operations"
    );
    expect(screen.getByRole("link", { name: /^Health/ }).getAttribute("href")).toBe("/status");
    expect(screen.queryByRole("link", { name: /^Backtest/ })).toBeNull();
    for (const label of ["Style", "Notifications", "Hidden deals", "Language"] as const) {
      expect(screen.queryByRole("link", { name: new RegExp(`^${label}$`) })).toBeNull();
    }
    expect(screen.queryByRole("link", { name: /Results so far|Statistics|^Stats/i })).toBeNull();

    const learn = screen.getByRole("region", { name: "Learn" });
    const learnHrefs = Array.from(learn.querySelectorAll("a")).map((a) => a.getAttribute("href"));
    expect(learnHrefs).toEqual([
      "/welcome",
      "/learn/how-it-works",
      "/learn/glossary",
      "/learn/onboarding",
    ]);
    expect(screen.queryByRole("link", { name: /About the app|About|^Product/i })).toBeNull();
    expect(screen.getByRole("link", { name: /Getting started/ }).textContent).toMatch(
      /Three short screens/
    );
    expect(screen.queryByRole("link", { name: /Daily history|Journal/i })).toBeNull();
  });

  it("omits Auto from Tools when Auto is on the bottom tab", () => {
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
    const settings = screen.getByRole("region", { name: "Settings" });
    const settingsHrefs = Array.from(settings.querySelectorAll("a")).map((a) =>
      a.getAttribute("href")
    );
    expect(settingsHrefs).toEqual(SETTINGS_GROUP_PATHS);
    expect(screen.getByRole("link", { name: /^Shared defaults/ }).getAttribute("href")).toBe(
      SHARED_DEFAULTS_PATH
    );

    const tools = screen.getByRole("region", { name: "Tools" });
    const hrefs = Array.from(tools.querySelectorAll("a")).map((a) => a.getAttribute("href"));
    expect(hrefs).not.toContain("/automation");
    expect(hrefs).not.toContain("/backtest");
    expect(hrefs).not.toContain("/learn/statistics");
    expect(hrefs).not.toContain("/config");
    expect(hrefs).toContain("/status");
  });

  it("links open deals under Tools", () => {
    render(
      <MemoryRouter>
        <MorePage />
      </MemoryRouter>
    );
    expect(screen.getByRole("link", { name: /My open deals/ }).getAttribute("href")).toBe(
      "/positions"
    );
  });

  it("links the connection check under Learn", () => {
    render(
      <MemoryRouter>
        <MorePage />
      </MemoryRouter>
    );
    const learn = screen.getByRole("region", { name: "Learn" });
    const link = Array.from(learn.querySelectorAll("a")).find((a) =>
      /^Check connection/.test(a.textContent ?? "")
    );
    expect(link?.getAttribute("href")).toBe("/learn/onboarding");
    expect(link?.textContent).toContain("Confirm this device can reach the app and the exchanges.");
  });
});
