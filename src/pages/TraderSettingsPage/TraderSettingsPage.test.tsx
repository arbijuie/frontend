import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import {
  DISPLAY_ALERTS_PATH,
  SHARED_DEFAULTS_PATH,
} from "../../lib/navigation";
import TraderSettingsPage from "./TraderSettingsPage";

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/settings" element={<TraderSettingsPage />} />
        <Route path={DISPLAY_ALERTS_PATH} element={<h1>Display & alerts</h1>} />
        <Route path={SHARED_DEFAULTS_PATH} element={<h1>Shared defaults</h1>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("TraderSettingsPage", () => {
  it("redirects bare /settings to Shared defaults", () => {
    renderAt("/settings");
    expect(screen.getByRole("heading", { level: 1, name: "Shared defaults" })).toBeTruthy();
  });

  it.each(["style", "notifications", "hidden-deals"] as const)(
    "redirects /settings#%s to Display & alerts",
    (hash) => {
      renderAt(`/settings#${hash}`);
      expect(screen.getByRole("heading", { level: 1, name: "Display & alerts" })).toBeTruthy();
    }
  );

  it("redirects other /settings hashes to Shared defaults", () => {
    renderAt("/settings#shared-screener");
    expect(screen.getByRole("heading", { level: 1, name: "Shared defaults" })).toBeTruthy();
  });
});
