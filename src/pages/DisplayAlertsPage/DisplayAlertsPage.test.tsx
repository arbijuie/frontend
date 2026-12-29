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
    expect(document.title).toBe("Display & alerts · ARBBIT");
    expect(screen.queryByRole("article")).toBeNull();
    expect(screen.queryByLabelText("Minimum expected profit")).toBeNull();

    const customize = screen.getByText("Customize").closest("details") as HTMLDetailsElement;
    expect(customize.open).toBe(false);
    fireEvent.click(screen.getByText("Customize"));
    fireEvent.click(screen.getByRole("button", { name: "Use Discovery style" }));
    expect(screen.getByRole("radio", { name: "Discovery" }).getAttribute("aria-checked")).toBe(
      "true"
    );

    const volume = screen.getByLabelText("Minimum 24h market volume") as HTMLInputElement;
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

    expect(screen.queryByLabelText("Minimum expected profit")).toBeNull();
    const volume = screen.getByLabelText("Minimum 24h market volume") as HTMLInputElement;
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

  it("puts Notifications and Hidden deals above Style and keeps their anchors", () => {
    renderPage();

    const ids = Array.from(document.querySelectorAll("section[id]")).map((node) => node.id);
    expect(ids).toEqual(["notifications", "hidden-deals", "style"]);
  });

  it("hides the fields the personal feed ignores and still saves their stored values", async () => {
    const ignored = {
      anti_churn_cooldown_s: 3600,
      anti_churn_score_multiplier: 1.5,
      basis_exit_bps: 3,
      basis_max_hold_multiplier: 1.5,
    };
    const stored = {
      anti_churn_cooldown_s: 1800,
      anti_churn_score_multiplier: 2,
      basis_exit_bps: 4,
      basis_max_hold_multiplier: 2,
    };
    const base = { min_volume_24h: 100000, ...ignored };
    const fields = Object.keys(base);
    const presets = { balanced: base, aggressive: { ...base, min_volume_24h: 50000 } };
    mockedUseConfig.mockReturnValue({
      data: { ...makeConfig(), ...base, runbook_config_fields: fields } as ConfigResponse,
      error: null,
      loading: false,
      fetching: false,
      refetch: vi.fn(),
    });
    mockedUseMePreferences.mockReturnValue({
      data: makePreferences({
        runbook_overrides: stored,
        effective_runbook_values: { ...base, ...stored },
        runbook_config_fields: fields,
        runbook_presets: presets,
      }) as never,
      error: null,
      loading: false,
      fetching: false,
      refetch: vi.fn(),
    });

    renderPage();
    fireEvent.click(screen.getByText("Customize"));

    for (const label of [
      "Re-entry wait time",
      "Switch-deal profit multiplier",
      "Price gap exit target",
      "Price gap hold time multiplier",
    ]) {
      expect(screen.queryByLabelText(label)).toBeNull();
    }

    fireEvent.change(screen.getByLabelText("Minimum 24h market volume"), {
      target: { value: "50000" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save style" }));

    await waitFor(() => {
      expect(mutateAsync).toHaveBeenCalledWith({
        preset: "balanced",
        runbook_overrides: { min_volume_24h: 50000, ...stored },
      });
    });

    mutateAsync.mockClear();
    fireEvent.click(screen.getByRole("radio", { name: "Bold" }));
    fireEvent.click(screen.getByRole("button", { name: "Save style" }));
    await waitFor(() => {
      expect(mutateAsync).toHaveBeenCalledWith({ preset: "aggressive", runbook_overrides: stored });
    });

    mutateAsync.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Use live defaults" }));
    fireEvent.click(screen.getByRole("button", { name: "Save style" }));
    await waitFor(() => {
      expect(mutateAsync).toHaveBeenCalledWith({ preset: null, runbook_overrides: {} });
    });
  });

  it("offers one style reset that clears the style on save", async () => {
    renderPage();

    expect(screen.queryByRole("button", { name: "Disable style" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Use live defaults" }));
    fireEvent.click(screen.getByRole("button", { name: "Save style" }));

    await waitFor(() => {
      expect(mutateAsync).toHaveBeenCalledWith({ preset: null, runbook_overrides: {} });
    });
  });

  it("can clear an invalid stored style with the same reset", async () => {
    mockedUseMePreferences.mockReturnValue({
      data: makePreferences({ selected_preset: null, invalid_profile: true }) as never,
      error: null,
      loading: false,
      fetching: false,
      refetch: vi.fn(),
    });
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Use live defaults" }));
    fireEvent.click(screen.getByRole("button", { name: "Save style" }));

    await waitFor(() => {
      expect(mutateAsync).toHaveBeenCalledWith({ preset: null, runbook_overrides: {} });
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

  it("shows Save and Reset only after a change", () => {
    renderPage();

    expect(screen.queryByRole("button", { name: "Save style" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Reset draft" })).toBeNull();

    const volume = screen.getByLabelText("Minimum 24h market volume");
    fireEvent.change(volume, { target: { value: "50000" } });
    expect(screen.getByRole("button", { name: "Save style" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Reset draft" })).toBeTruthy();

    fireEvent.change(volume, { target: { value: "100000" } });
    expect(screen.queryByRole("button", { name: "Save style" })).toBeNull();
  });

  it("disables style Save while any preference write is pending", () => {
    const { rerender } = renderPage();
    fireEvent.click(screen.getByRole("radio", { name: "Careful" }));

    mockedUseUpdateMePreferences.mockReturnValue({
      mutateAsync,
      isPending: true,
    } as never);
    rerender(
      <MemoryRouter initialEntries={["/settings/display-alerts"]}>
        <DisplayAlertsPage />
      </MemoryRouter>
    );

    const save = screen.getByRole("button", { name: "Save style" }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);
  });
});
