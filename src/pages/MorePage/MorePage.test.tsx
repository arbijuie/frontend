import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ME_PREFERENCES_QUERY_KEY } from "../../hooks/useMePreferences";
import MorePage from "./MorePage";

describe("MorePage", () => {
  it("keeps gated tools under For experts and Learn under operator paths", () => {
    render(
      <MemoryRouter>
        <MorePage />
      </MemoryRouter>
    );
    const experts = screen.getByRole("region", { name: "For experts" });
    const hrefs = Array.from(experts.querySelectorAll("a")).map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual([
      "/config",
      "/automation",
      "/positions",
      "/execution/preflight",
      "/operations",
    ]);
    expect(screen.getByRole("link", { name: /Full config/ }).getAttribute("href")).toBe("/config");
    expect(screen.getByRole("link", { name: /Full config/ }).textContent).toMatch(
      /Shared runbook and runtime settings/
    );
    expect(screen.queryByRole("link", { name: /^Backtest/ })).toBeNull();
    expect(screen.queryByRole("link", { name: /Style|Notifications|Hidden deals|Language/ })).toBeNull();

    const learn = screen.getByRole("region", { name: "Learn" });
    const learnHrefs = Array.from(learn.querySelectorAll("a")).map((a) => a.getAttribute("href"));
    expect(learnHrefs).toEqual([
      "/welcome",
      "/learn/how-it-works",
      "/learn/glossary",
      "/learn/statistics",
      "/learn/onboarding",
    ]);
    expect(screen.queryByRole("link", { name: /About the app/i })).toBeNull();
    expect(screen.getByRole("link", { name: /Getting started/ }).textContent).toMatch(
      /Three short screens/
    );

    // Settings is on the primary bar in default mode — no prefs subsection under More.
    expect(screen.queryByRole("region", { name: "Settings" })).toBeNull();
    expect(screen.queryByRole("link", { name: /Daily history|Journal/i })).toBeNull();
  });

  it("adds one Settings row and omits Auto when Auto is on the bottom tab", () => {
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
    expect(settingsHrefs).toEqual(["/settings"]);
    expect(screen.getByRole("link", { name: /^Settings/ }).getAttribute("href")).toBe("/settings");

    const experts = screen.getByRole("region", { name: "For experts" });
    const hrefs = Array.from(experts.querySelectorAll("a")).map((a) => a.getAttribute("href"));
    expect(hrefs).not.toContain("/automation");
    expect(hrefs).not.toContain("/backtest");
    expect(hrefs).toContain("/config");
  });

  it("links expert open deals under For experts", () => {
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
