import type { ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AppShell } from "./App";

vi.mock("./components/OpportunitiesSocketProvider/OpportunitiesSocketProvider", () => ({
  default: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
vi.mock("./pages/OpportunitiesPage/OpportunitiesPage", () => ({
  default: () => <h1>Opportunities page mock</h1>,
}));
vi.mock("./pages/PositionsPage/PositionsPage", () => ({
  default: () => <h1>Positions page mock</h1>,
}));
vi.mock("./pages/StatusPage/StatusPage", () => ({
  default: () => <h1>Status page mock</h1>,
}));
vi.mock("./pages/BacktestPage/BacktestPage", () => ({
  default: () => <h1>Backtest page mock</h1>,
}));
vi.mock("./pages/ExecutionPreflightPage/ExecutionPreflightPage", () => ({
  default: () => <h1>Execution readiness</h1>,
}));
vi.mock("./pages/AutomationPage/AutomationPage", () => ({
  default: () => <h1>Automation page mock</h1>,
}));
vi.mock("./pages/SharedDefaultsPage/SharedDefaultsPage", () => ({
  default: () => {
    throw new Error("settings exploded");
  },
}));

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppShell />
    </MemoryRouter>
  );
}

describe("AppShell routing", () => {
  it.each([
    ["/", "Opportunities page mock"],
    ["/positions", "Positions page mock"],
    ["/", "Opportunities page mock"],
    ["/backtest", "Backtest page mock"],
    ["/execution/preflight", "Execution readiness"],
    ["/automation", "Automation page mock"],
  ])("renders %s by direct URL", (path, heading) => {
    renderAt(path);
    expect(screen.getByRole("heading", { level: 1, name: heading })).toBeTruthy();
    expect(screen.getByRole("navigation", { name: "Primary" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Go back" })).toBeTruthy();
  });

  it("renders a not-found page for unknown routes and keeps navigation available", () => {
    renderAt("/nope");
    expect(screen.getByRole("heading", { level: 1, name: "Page not found" })).toBeTruthy();
    expect(screen.getByText('No section matches "/nope"')).toBeTruthy();
    expect(screen.getByRole("link", { name: "Go to Deals" }).getAttribute("href")).toBe(
      "/"
    );
    expect(screen.getByRole("navigation", { name: "Primary" })).toBeTruthy();
  });

  it("renders not-found for legacy execution route", () => {
    renderAt("/execution");
    expect(screen.getByRole("heading", { level: 1, name: "Page not found" })).toBeTruthy();
    expect(screen.getByText('No section matches "/execution"')).toBeTruthy();
  });

  it("redirects legacy /config to Shared defaults", () => {
    renderAt("/config");
    // SharedDefaultsPage is mocked to throw so the redirect still lands in the route boundary.
    expect(screen.getByRole("alert").textContent).toContain("Error: settings exploded");
    expect(screen.getByRole("navigation", { name: "Primary" })).toBeTruthy();
  });

  it("contains a page render error inside the route boundary", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    // Bare /settings redirects to Shared defaults (mocked to throw).
    renderAt("/settings");
    expect(screen.getByRole("alert").textContent).toContain("Error: settings exploded");
    expect(screen.getByRole("navigation", { name: "Primary" })).toBeTruthy();
    consoleError.mockRestore();
  });

  it("returns to Deals when opened on an operator deep link with no history", () => {
    renderAt("/positions");
    fireEvent.click(screen.getByRole("button", { name: "Go back" }));
    expect(screen.getByRole("heading", { level: 1, name: "Opportunities page mock" })).toBeTruthy();
  });
});
