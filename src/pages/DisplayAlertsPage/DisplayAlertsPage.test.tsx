import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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
import DisplayAlertsPage from "./DisplayAlertsPage";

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
    min_volume_24h: 100000,
    runbook_config_fields: ["min_score_bps", "min_volume_24h"],
    runbook_presets: {
      conservative: { min_score_bps: 12, min_volume_24h: 250000 },
      balanced: { min_score_bps: 8, min_volume_24h: 100000 },
      aggressive: { min_score_bps: 5, min_volume_24h: 50000 },
      exploratory: { min_score_bps: 4, min_volume_24h: 0 },
    },
  } as unknown as ConfigResponse;
}

function makePreferences(overrides: Record<string, unknown> = {}) {
  return {
    selected_preset: "balanced",
    runbook_overrides: {},
    effective_runbook_values: { min_score_bps: 8, min_volume_24h: 100000 },
    runbook_config_fields: ["min_score_bps", "min_volume_24h"],
    runbook_presets: {
      conservative: { min_score_bps: 12, min_volume_24h: 250000 },
      balanced: { min_score_bps: 8, min_volume_24h: 100000 },
      aggressive: { min_score_bps: 5, min_volume_24h: 50000 },
      exploratory: { min_score_bps: 4, min_volume_24h: 0 },
    },
    tutorial: {
      welcome_hint_dismissed: false,
      welcome_completed: false,
      onboarding_completed: false,
    },
    hidden_deals: [],
    updated_at: null,
    ...overrides,
  };
}

function renderPage(path = "/settings/display-alerts") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <DisplayAlertsPage />
    </MemoryRouter>
  );
}

describe("DisplayAlertsPage", () => {
  const mutateAsync = vi.fn().mockResolvedValue({});
  const updateTelegramMutateAsync = vi.fn().mockResolvedValue({});

  beforeEach(() => {
    mutateAsync.mockClear();
    mutateAsync.mockResolvedValue({});
    updateTelegramMutateAsync.mockClear();
    updateTelegramMutateAsync.mockResolvedValue({});
    mockedUseConfig.mockReturnValue({
      data: makeConfig(),
      error: null,
      loading: false,
      fetching: false,
      refetch: vi.fn(),
    });
    mockedUseMePreferences.mockReturnValue({
      data: makePreferences() as never,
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

  it("shows preset radios and editable values; save writes preset + overrides", async () => {
    renderPage();

    expect(screen.getByRole("heading", { level: 1, name: "Display & alerts" })).toBeTruthy();
    expect(document.title).toBe("Display & alerts · Arbijuie");
    expect(screen.queryByRole("article")).toBeNull();
    expect(screen.queryByLabelText("Minimum expected profit (bps)")).toBeNull();

    fireEvent.click(screen.getByText("For experts: Discovery style"));
    const discovery = screen.getByRole("radio", { name: /Discovery/ });
    fireEvent.click(discovery);

    const volume = screen.getByLabelText("Minimum 24h market volume ($)") as HTMLInputElement;
    expect(volume.value).toBe("0");

    fireEvent.change(volume, { target: { value: "1000" } });
    fireEvent.click(screen.getByRole("button", { name: "Save style" }));

    await waitFor(() => {
      expect(mutateAsync).toHaveBeenCalledWith({
        preset: "exploratory",
        runbook_overrides: { min_volume_24h: 1000 },
      });
    });
  });

  it("keeps a hidden Deals score override when Style saves a volume tweak", async () => {
    mockedUseMePreferences.mockReturnValue({
      data: makePreferences({
        runbook_overrides: { min_score_bps: 11 },
        effective_runbook_values: { min_score_bps: 11, min_volume_24h: 100000 },
      }) as never,
      error: null,
      loading: false,
      fetching: false,
      refetch: vi.fn(),
    });

    renderPage();

    expect(screen.queryByLabelText("Minimum expected profit (bps)")).toBeNull();
    const volume = screen.getByLabelText("Minimum 24h market volume ($)") as HTMLInputElement;
    expect(volume.value).toBe("100000");

    fireEvent.change(volume, { target: { value: "50000" } });
    fireEvent.click(screen.getByRole("button", { name: "Save style" }));

    await waitFor(() => {
      expect(mutateAsync).toHaveBeenCalledWith({
        preset: "balanced",
        runbook_overrides: { min_score_bps: 11, min_volume_24h: 50000 },
      });
    });
  });

  it("scrolls to #style when opened with that hash", () => {
    const scrollIntoView = vi.fn();
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = scrollIntoView;

    try {
      renderPage("/settings/display-alerts#style");
      expect(document.getElementById("style")).toBeTruthy();
      expect(scrollIntoView).toHaveBeenCalled();
    } finally {
      Element.prototype.scrollIntoView = original;
    }
  });

  it("omits the notifications toggle when alerts are unavailable and drops unused Language", () => {
    renderPage();

    expect(screen.getByRole("region", { name: "Notifications" }).textContent).toContain(
      "Telegram alerts are turned off on this server."
    );
    expect(screen.queryByRole("switch")).toBeNull();
    expect(screen.queryByRole("region", { name: "Language" })).toBeNull();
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
      data: makePreferences({
        hidden_deals: ["PRL:lighter:binance", "AERO:hyperliquid:lighter"],
      }) as never,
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

    expect(screen.queryByRole("radiogroup", { name: "Trading style preset" })).toBeNull();
    expect(
      screen.getByText(/until your profile and the runtime settings load/)
    ).toBeTruthy();
  });

  it("disables style Save while any preference write is pending", () => {
    mockedUseUpdateMePreferences.mockReturnValue({
      mutateAsync,
      isPending: true,
    } as never);

    renderPage();

    fireEvent.click(screen.getByText("For experts: Discovery style"));
    fireEvent.click(screen.getByRole("radio", { name: /Discovery/ }));
    const save = screen.getByRole("button", { name: "Save style" }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);
  });
});
