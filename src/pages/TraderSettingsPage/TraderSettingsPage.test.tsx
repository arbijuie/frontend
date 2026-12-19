import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";
import {
  DISPLAY_ALERTS_PATH,
  SHARED_DEFAULTS_PATH,
} from "../../lib/navigation";
import TraderSettingsPage from "./TraderSettingsPage";

function Where() {
  const { pathname, hash } = useLocation();
  return <div data-testid="where">{`${pathname}${hash}`}</div>;
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/settings" element={<TraderSettingsPage />} />
        <Route path={DISPLAY_ALERTS_PATH} element={<Where />} />
        <Route path={SHARED_DEFAULTS_PATH} element={<Where />} />
      </Routes>
    </MemoryRouter>
  );
}

describe("TraderSettingsPage", () => {
  it("redirects bare /settings to Shared defaults", () => {
    renderAt("/settings");
    expect(screen.getByTestId("where").textContent).toBe(SHARED_DEFAULTS_PATH);
  });

  it.each(["style", "notifications", "hidden-deals"] as const)(
    "redirects /settings#%s to Display & alerts keeping the hash",
    (hash) => {
      renderAt(`/settings#${hash}`);
      expect(screen.getByTestId("where").textContent).toBe(`${DISPLAY_ALERTS_PATH}#${hash}`);
    }
  );

  it("redirects other /settings hashes to Shared defaults without keeping the hash", () => {
    renderAt("/settings#shared-screener");
    expect(screen.getByTestId("where").textContent).toBe(SHARED_DEFAULTS_PATH);
  });
});
