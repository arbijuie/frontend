import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ConfigResponse } from "../../api/types";
import { useConfig } from "../../hooks/useConfig";
import { useMePreferences } from "../../hooks/useMePreferences";
import { useUpdateMePreferences } from "../../hooks/useUpdateMePreferences";
import {
  useTelegramSubscription,
  useUpdateTelegramSubscription,
} from "../../hooks/useTelegramSubscription";
import { PRODUCT_MODES } from "../../lib/productModes";
import TraderSettingsPage from "./TraderSettingsPage";

const screenerPanelMounts = vi.fn();

vi.mock("../SettingsScreenerPanel/SettingsScreenerPanel", () => ({
  default: function MockSettingsScreenerPanel() {
    screenerPanelMounts();
    // Local draft state resets only when TraderSettingsPage remounts this panel
    // (screenerResetKey) after a successful Style apply — no setState-in-effect.
    const [draft, setDraft] = useState("");
    return (
      <div data-testid="settings-screener-panel">
        <label>
          Screener draft
          <input
            aria-label="Screener draft"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
        </label>
      </div>
    );
  },
}));

vi.mock("../../hooks/useConfig", () => ({
  useConfig: vi.fn(),
}));

vi.mock("../../hooks/useMePreferences", () => ({
  useMePreferences: vi.fn(),
}));

vi.mock("../../hooks/useUpdateMePreferences", () => ({
  useUpdateMePreferences: vi.fn(),
}));

vi.mock("../../hooks/useTelegramSubscription", () => ({
  useTelegramSubscription: vi.fn(),
  useUpdateTelegramSubscription: vi.fn(),
}));

const mockedUseConfig = vi.mocked(useConfig);
const mockedUseMePreferences = vi.mocked(useMePreferences);
const mockedUseUpdateMePreferences = vi.mocked(useUpdateMePreferences);
const mockedUseTelegramSubscription = vi.mocked(useTelegramSubscription);
const mockedUseUpdateTelegramSubscription = vi.mocked(useUpdateTelegramSubscription);

function makeConfig(): ConfigResponse {
  return {
    min_score_bps: 8,
    runbook_config_fields: ["min_score_bps"],
    runbook_presets: {
      conservative: { min_score_bps: 12 },
      balanced: { min_score_bps: 8 },
      aggressive: { min_score_bps: 5 },
      exploratory: { min_score_bps: 4 },
    },
  } as unknown as ConfigResponse;
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/settings"]}>
      <TraderSettingsPage />
    </MemoryRouter>
  );
}

describe("TraderSettingsPage", () => {
  const mutateAsync = vi.fn().mockResolvedValue({});
  const updateTelegramMutateAsync = vi.fn().mockResolvedValue({});

  beforeEach(() => {
    mutateAsync.mockClear();
    mutateAsync.mockResolvedValue({});
    updateTelegramMutateAsync.mockClear();
    updateTelegramMutateAsync.mockResolvedValue({});
    screenerPanelMounts.mockClear();
    mockedUseConfig.mockReturnValue({
      data: makeConfig(),
      error: null,
      loading: false,
      fetching: false,
      refetch: vi.fn(),
    });
    mockedUseMePreferences.mockReturnValue({
      data: {
        selected_preset: "balanced",
        runbook_overrides: {},
        hidden_deals: [],
      } as never,
      error: null,
      loading: false,
      fetching: false,
      refetch: vi.fn(),
    });
    mockedUseUpdateMePreferences.mockReturnValue({
      mutateAsync,
      isPending: false,
    } as never);
    mockedUseTelegramSubscription.mockReturnValue({
      data: null,
      error: null,
      loading: false,
      fetching: false,
      refetch: vi.fn(),
      available: false,
      canManage: false,
      subscribed: false,
    } as never);
    mockedUseUpdateTelegramSubscription.mockReturnValue({
      mutateAsync: updateTelegramMutateAsync,
      mutate: vi.fn(),
      isPending: false,
    } as never);
  });

  it("renders style cards and applies the unchanged preset key with empty overrides", async () => {
    renderPage();

    expect(screen.getByRole("heading", { level: 1, name: "Settings" })).toBeTruthy();
    expect(document.title).toBe("Settings · Arbijuie");
    const balanced = PRODUCT_MODES.find((mode) => mode.preset === "balanced");
    const discovery = PRODUCT_MODES.find((mode) => mode.preset === "exploratory");
    expect(balanced).toBeTruthy();
    expect(discovery).toBeTruthy();
    const cards = screen.getAllByRole("article");
    expect(cards.map((card) => card.querySelector("h3")?.textContent)).toEqual(
      PRODUCT_MODES.map((mode) => mode.label)
    );
    expect(
      within(screen.getByRole("article", { name: balanced?.label })).getByRole("status").textContent
    ).toBe("Currently active");
    const mountsBeforeApply = screenerPanelMounts.mock.calls.length;
    expect(mountsBeforeApply).toBeGreaterThanOrEqual(1);
    const draftInput = screen.getByLabelText("Screener draft") as HTMLInputElement;
    fireEvent.change(draftInput, { target: { value: "unsaved-override" } });
    expect(draftInput.value).toBe("unsaved-override");

    fireEvent.click(screen.getByRole("button", { name: `Apply ${discovery?.label} mode` }));

    await waitFor(() => {
      expect(mutateAsync).toHaveBeenCalledWith({
        preset: "exploratory",
        runbook_overrides: {},
      });
    });
    // Remount clears unsaved screener drafts that would otherwise stick after style apply.
    await waitFor(() => {
      expect(screenerPanelMounts.mock.calls.length).toBeGreaterThan(mountsBeforeApply);
      expect((screen.getByLabelText("Screener draft") as HTMLInputElement).value).toBe("");
    });
  });

  it("retries hash scroll until #screener exists (cold-load #screener)", () => {
    vi.useFakeTimers();
    const scrollIntoView = vi.fn();

    render(
      <MemoryRouter initialEntries={["/settings#screener"]}>
        <TraderSettingsPage />
      </MemoryRouter>
    );

    expect(document.getElementById("screener")).toBeNull();
    expect(scrollIntoView).not.toHaveBeenCalled();

    const el = document.createElement("section");
    el.id = "screener";
    el.scrollIntoView = scrollIntoView;
    document.body.appendChild(el);

    vi.advanceTimersByTime(400);
    expect(scrollIntoView).toHaveBeenCalled();

    el.remove();
    vi.useRealTimers();
  });

  it("omits the notifications toggle when alerts are unavailable and drops unused Language", () => {
    renderPage();

    expect(screen.getByRole("region", { name: "Notifications" }).textContent).toContain(
      "Telegram alerts are turned off on this server."
    );
    expect(screen.queryByRole("switch")).toBeNull();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByRole("region", { name: "Language" })).toBeNull();
    expect(screen.getByTestId("settings-screener-panel")).toBeTruthy();
  });

  it("renders a working Telegram notification switch when the user can manage alerts", () => {
    mockedUseTelegramSubscription.mockReturnValue({
      data: {
        subscribed: false,
        principal_id: "telegram:42",
        chat_id: null,
        updated_at: null,
        available: true,
        can_manage: true,
      },
      error: null,
      loading: false,
      fetching: false,
      refetch: vi.fn(),
      available: true,
      canManage: true,
      subscribed: false,
    } as never);

    renderPage();

    const toggle = screen.getByRole("switch", {
      name: "Tell me when a deal is ready",
    }) as HTMLInputElement;
    expect(toggle.checked).toBe(false);

    fireEvent.click(toggle);

    expect(updateTelegramMutateAsync).toHaveBeenCalledWith(true);
  });

  it("lists hidden deals and lets the user unhide one or all of them", () => {
    mockedUseMePreferences.mockReturnValue({
      data: {
        selected_preset: "balanced",
        runbook_overrides: {},
        hidden_deals: ["PRL:lighter:binance", "AERO:hyperliquid:lighter"],
      } as never,
      error: null,
      loading: false,
      fetching: false,
      refetch: vi.fn(),
    });

    renderPage();

    const hiddenSection = screen.getByRole("region", { name: "Hidden deals" });
    expect(hiddenSection.textContent).toContain("PRL");
    expect(hiddenSection.textContent).toContain("Buy on lighter → Sell on binance");

    fireEvent.click(screen.getByRole("button", { name: "Unhide PRL (lighter to binance)" }));
    expect(mutateAsync).toHaveBeenCalledWith({
      hidden_deals: ["AERO:hyperliquid:lighter"],
    });

    fireEvent.click(screen.getByRole("button", { name: "Unhide all" }));
    expect(mutateAsync).toHaveBeenCalledWith({
      hidden_deals: [],
    });
  });

  it("does not offer a style when the profile cannot be loaded", () => {
    mockedUseMePreferences.mockReturnValue({
      data: null,
      error: "offline",
      loading: false,
      fetching: false,
      refetch: vi.fn(),
    });
    renderPage();

    expect(screen.queryByRole("button", { name: /Apply .* mode/ })).toBeNull();
    expect(
      screen.getByText(/until your profile and the runtime settings load/)
    ).toBeTruthy();
  });
});
