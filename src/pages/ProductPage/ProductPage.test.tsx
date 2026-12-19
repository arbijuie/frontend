import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi, afterEach } from "vitest";
import ProductPage from "./ProductPage";

describe("ProductPage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("explains the product and every mode without calling the API", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    render(
      <MemoryRouter>
        <ProductPage />
      </MemoryRouter>
    );

    expect(screen.getByRole("heading", { level: 1, name: "About" })).toBeTruthy();
    for (const name of ["Careful", "Balanced", "Bold", "Discovery"]) {
      expect(screen.getByRole("article", { name })).toBeTruthy();
    }
    expect(screen.getByRole("table")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(document.title).toBe("About · Arbijuie");
  });

  it("sends every mode card to Settings, where the mode is a personal choice", () => {
    render(
      <MemoryRouter>
        <ProductPage />
      </MemoryRouter>
    );

    const lead = screen.getByText(/each user picks a mode in settings/i);
    expect(lead.textContent).toContain("never changes the shared runtime settings");
    expect(screen.queryByText(/operators switch modes/i)).toBeNull();

    for (const name of ["Careful", "Balanced", "Bold", "Discovery"]) {
      const card = within(screen.getByRole("article", { name }));
      const link = card.getByRole("link", { name: `Choose in Display & alerts: ${name}` });
      expect(link.getAttribute("href")).toBe("/settings/display-alerts");
    }
  });
});
