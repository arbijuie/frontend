import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ConfigResponse } from "../../api/types";
import type { MePreferencesResponse } from "../../api/me-preferences";
import RuntimeKnobsCard from "./RuntimeKnobsCard";

const mutateAsync = vi.fn();

vi.mock("../../hooks/useUpdateMePreferences", () => ({
  useUpdateMePreferences: () => ({
    mutateAsync,
    isPending: false,
  }),
}));

function makeConfig(overrides: Partial<ConfigResponse> = {}): ConfigResponse {
  return {
    min_score_bps: 5,
    expected_hold_hours: 48,
    default_order_size_usd: 100,
    max_entry_slippage_bps: 20,
    max_reasonable_apr: 500,
    min_depth_quality: "B",
    runbook_config_fields: [
      "min_score_bps",
      "expected_hold_hours",
      "default_order_size_usd",
      "max_entry_slippage_bps",
      "max_reasonable_apr",
      "min_volume_24h",
    ],
    runbook_presets: {
      conservative: { min_score_bps: 12, expected_hold_hours: 72 },
      balanced: { min_score_bps: 8, expected_hold_hours: 48 },
      aggressive: { min_score_bps: 5, expected_hold_hours: 24 },
      exploratory: { min_score_bps: 4, expected_hold_hours: 12 },
    },
    ...overrides,
  } as ConfigResponse;
}

function makePreferences(
  overrides: Partial<MePreferencesResponse> = {}
): MePreferencesResponse {
  return {
    selected_preset: "balanced",
    runbook_overrides: { min_volume_24h: 250_000 },
    effective_runbook_values: {
      min_score_bps: 8,
      expected_hold_hours: 48,
      default_order_size_usd: 100,
      max_entry_slippage_bps: 20,
      max_reasonable_apr: 500,
      min_volume_24h: 250_000,
    },
    runbook_config_fields: [
      "min_score_bps",
      "expected_hold_hours",
      "default_order_size_usd",
      "max_entry_slippage_bps",
      "max_reasonable_apr",
      "min_volume_24h",
    ],
    runbook_presets: {
      conservative: { min_score_bps: 12, expected_hold_hours: 72, min_volume_24h: 1_000_000 },
      balanced: { min_score_bps: 8, expected_hold_hours: 48, min_volume_24h: 250_000 },
      aggressive: { min_score_bps: 5, expected_hold_hours: 24, min_volume_24h: 0 },
      exploratory: { min_score_bps: 4, expected_hold_hours: 12, min_volume_24h: 0 },
    },
    tutorial: { welcome_completed: true },
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  } as MePreferencesResponse;
}

describe("RuntimeKnobsCard", () => {
  beforeEach(() => {
    mutateAsync.mockReset();
    mutateAsync.mockResolvedValue(makePreferences());
  });

  it("renders read-only pills when not editable", () => {
    render(<RuntimeKnobsCard config={makeConfig()} />);
    expect(screen.getByText(/score:\s*5 bps/i)).toBeTruthy();
    expect(screen.getByText(/depth:\s*B/i)).toBeTruthy();
    expect(screen.queryByRole("spinbutton")).toBeNull();
    expect(screen.queryByRole("button", { name: "Balanced" })).toBeNull();
  });

  it("shows editable inputs from effective preferences and keeps depth read-only", () => {
    render(
      <RuntimeKnobsCard config={makeConfig()} mePreferences={makePreferences()} editable />
    );
    expect((screen.getByLabelText("Minimum expected profit") as HTMLInputElement).value).toBe(
      "8"
    );
    expect(screen.getByText(/depth:\s*B/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Help: Minimum expected profit" }));
    expect(screen.getByRole("tooltip").textContent).toContain("Lowest expected profit");
    expect(screen.getByRole("button", { name: "Balanced" }).getAttribute("aria-pressed")).toBe(
      "true"
    );
  });

  it("saves a knob via PATCH /me/preferences when the value changes", async () => {
    render(
      <RuntimeKnobsCard config={makeConfig()} mePreferences={makePreferences()} editable />
    );
    const score = screen.getByLabelText("Minimum expected profit");
    fireEvent.change(score, { target: { value: "11" } });
    fireEvent.blur(score);

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1));
    expect(mutateAsync).toHaveBeenCalledWith({
      preset: "balanced",
      runbook_overrides: {
        min_score_bps: 11,
      },
    });
  });

  it("preserves a true override outside the knobs when editing score", async () => {
    const preferences = makePreferences({
      runbook_overrides: { min_volume_24h: 999_000 },
      effective_runbook_values: {
        min_score_bps: 8,
        expected_hold_hours: 48,
        default_order_size_usd: 100,
        max_entry_slippage_bps: 20,
        max_reasonable_apr: 500,
        min_volume_24h: 999_000,
      },
    });
    render(<RuntimeKnobsCard config={makeConfig()} mePreferences={preferences} editable />);
    const score = screen.getByLabelText("Minimum expected profit");
    fireEvent.change(score, { target: { value: "11" } });
    fireEvent.blur(score);

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1));
    expect(mutateAsync).toHaveBeenCalledWith({
      preset: "balanced",
      runbook_overrides: {
        min_score_bps: 11,
        min_volume_24h: 999_000,
      },
    });
  });

  it("applies a style preset with empty overrides", async () => {
    render(
      <RuntimeKnobsCard config={makeConfig()} mePreferences={makePreferences()} editable />
    );
    fireEvent.click(screen.getByRole("button", { name: "Bold" }));

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1));
    expect(mutateAsync).toHaveBeenCalledWith({
      preset: "aggressive",
      runbook_overrides: {},
    });
  });

  it("keeps hidden stored values when applying a style preset", async () => {
    const preferences = makePreferences({
      runbook_overrides: { min_volume_24h: 250_000, anti_churn_cooldown_s: 1800 },
    });
    render(<RuntimeKnobsCard config={makeConfig()} mePreferences={preferences} editable />);
    fireEvent.click(screen.getByRole("button", { name: "Bold" }));

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1));
    expect(mutateAsync).toHaveBeenCalledWith({
      preset: "aggressive",
      runbook_overrides: { anti_churn_cooldown_s: 1800 },
    });
  });

  it("rejects an out-of-range knob value next to the knob", () => {
    render(
      <RuntimeKnobsCard config={makeConfig()} mePreferences={makePreferences()} editable />
    );
    const score = screen.getByLabelText("Minimum expected profit");
    fireEvent.change(score, { target: { value: "1500" } });
    fireEvent.blur(score);

    expect(mutateAsync).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toBe("Enter at least 0 and at most 1000.");
    expect(score.getAttribute("aria-invalid")).toBe("true");
  });

  it("shows an ungrouped order size in the editable number input", () => {
    const preferences = makePreferences({
      effective_runbook_values: {
        min_score_bps: 8,
        expected_hold_hours: 48,
        default_order_size_usd: 1000,
        max_entry_slippage_bps: 20,
        max_reasonable_apr: 500,
        min_volume_24h: 250_000,
      },
    });
    render(<RuntimeKnobsCard config={makeConfig()} mePreferences={preferences} editable />);
    expect((screen.getByLabelText("Default deal size") as HTMLInputElement).value).toBe("1000");
  });

  it("keeps grouped order size on read-only pills", () => {
    render(<RuntimeKnobsCard config={makeConfig({ default_order_size_usd: 1000 })} />);
    expect(
      screen.getByText(new RegExp(`order:\\s*\\$${Number(1000).toLocaleString()}`))
    ).toBeTruthy();
  });

  it("rejects an empty knob draft instead of saving zero", async () => {
    render(
      <RuntimeKnobsCard config={makeConfig()} mePreferences={makePreferences()} editable />
    );
    const score = screen.getByLabelText("Minimum expected profit") as HTMLInputElement;
    fireEvent.change(score, { target: { value: "" } });
    fireEvent.blur(score);

    expect(mutateAsync).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toMatch(/Invalid value/i);
    expect(score.value).toBe("");
  });

  it("saves a typed zero when it differs from the current value", async () => {
    render(
      <RuntimeKnobsCard config={makeConfig()} mePreferences={makePreferences()} editable />
    );
    const score = screen.getByLabelText("Minimum expected profit");
    fireEvent.change(score, { target: { value: "0" } });
    fireEvent.blur(score);

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1));
    expect(mutateAsync).toHaveBeenCalledWith({
      preset: "balanced",
      runbook_overrides: {
        min_score_bps: 0,
      },
    });
  });

  it("cancels a pending knob edit on Escape without saving", () => {
    render(
      <RuntimeKnobsCard config={makeConfig()} mePreferences={makePreferences()} editable />
    );
    const score = screen.getByLabelText("Minimum expected profit") as HTMLInputElement;
    score.focus();
    fireEvent.change(score, { target: { value: "11" } });
    fireEvent.keyDown(score, { key: "Escape" });
    fireEvent.blur(score);

    expect(mutateAsync).not.toHaveBeenCalled();
    expect(score.value).toBe("8");
  });

  it("saves once on Enter", async () => {
    render(
      <RuntimeKnobsCard config={makeConfig()} mePreferences={makePreferences()} editable />
    );
    const score = screen.getByLabelText("Minimum expected profit");
    score.focus();
    fireEvent.change(score, { target: { value: "11" } });
    fireEvent.keyDown(score, { key: "Enter" });

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1));
    expect(mutateAsync).toHaveBeenCalledWith({
      preset: "balanced",
      runbook_overrides: {
        min_score_bps: 11,
      },
    });
  });
});
