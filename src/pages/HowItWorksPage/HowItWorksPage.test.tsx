import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import HowItWorksPage from "./HowItWorksPage";
import { COST_ITEMS, VERDICTS } from "../../lib/howItWorks";

function renderPage() {
  return render(
    <MemoryRouter>
      <HowItWorksPage />
    </MemoryRouter>
  );
}

describe("HowItWorksPage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("explains the deal, verdicts, and costs without calling the API", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    renderPage();

    expect(screen.getByRole("heading", { level: 1, name: "How it works" })).toBeTruthy();
    expect(screen.queryByRole("list", { name: "Screener pipeline" })).toBeNull();
    const verdicts = screen.getByRole("list", { name: "Route verdicts" });
    expect(verdicts.querySelectorAll("li")).toHaveLength(VERDICTS.length);
    expect(verdicts?.textContent ?? "").toContain("Ready");
    expect(verdicts?.textContent ?? "").toContain("On watch");
    expect(verdicts?.textContent ?? "").toContain("Blocked");
    expect(
      screen.getByRole("list", { name: "Costs deducted from the edge" }).querySelectorAll("li")
    ).toHaveLength(COST_ITEMS.length);
    expect(screen.getByText(/Opening stays in test mode on first run/)).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByText(/will appear here/)).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(document.title).toBe("How it works · Arbijuie");
  });

  it("links each verdict to Deals with that status and keeps the pipeline static", () => {
    renderPage();

    const verdicts = within(screen.getByRole("list", { name: "Route verdicts" }));
    expect(
      verdicts.getByRole("link", { name: "Ready: show ready deals" }).getAttribute("href")
    ).toBe("/?status=ready");
    expect(
      verdicts.getByRole("link", { name: "On watch: show watching deals" }).getAttribute("href")
    ).toBe("/?status=watching");
    expect(
      verdicts.getByRole("link", { name: "Blocked: show blocked deals" }).getAttribute("href")
    ).toBe("/?status=blocked");
  });
});
