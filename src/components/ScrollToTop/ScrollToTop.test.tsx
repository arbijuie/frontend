import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { useEffect } from "react";
import ScrollToTop from "./ScrollToTop";

function NavigateAway({ to }: { to: string }) {
  const navigate = useNavigate();
  useEffect(() => {
    navigate(to);
  }, [navigate, to]);
  return <div>from</div>;
}

describe("ScrollToTop", () => {
  const scrollTo = vi.fn();

  beforeEach(() => {
    scrollTo.mockClear();
    Object.defineProperty(window, "scrollTo", { configurable: true, value: scrollTo });
  });

  afterEach(() => {
    scrollTo.mockReset();
  });

  it("scrolls to top when navigating without a hash", () => {
    render(
      <MemoryRouter initialEntries={["/more"]}>
        <ScrollToTop />
        <Routes>
          <Route path="/more" element={<NavigateAway to="/settings/shared-defaults" />} />
          <Route path="/settings/shared-defaults" element={<div>Shared</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText("Shared")).toBeTruthy();
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it("does not force scroll when the destination has a hash", () => {
    render(
      <MemoryRouter initialEntries={["/more"]}>
        <ScrollToTop />
        <Routes>
          <Route path="/more" element={<NavigateAway to="/settings/display-alerts#style" />} />
          <Route path="/settings/display-alerts" element={<div>Display</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText("Display")).toBeTruthy();
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
