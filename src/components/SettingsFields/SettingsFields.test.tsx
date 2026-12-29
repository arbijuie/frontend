import { fireEvent, render, screen } from "@testing-library/react";
import { FIELD_HELP } from "../../lib/settingsLabels";
import { SettingsFieldGrid } from "./SettingsFields";

function description(input: HTMLElement): string {
  return (input.getAttribute("aria-describedby") ?? "")
    .split(" ")
    .map((id) => document.getElementById(id)?.textContent ?? "")
    .join(" ");
}

describe("SettingsFieldGrid", () => {
  it("moves help into a tooltip and keeps unit and help in the input description", () => {
    render(
      <SettingsFieldGrid
        fields={["min_score_bps"]}
        draft={{ min_score_bps: "5" }}
        idPrefix="t"
        onChange={vi.fn()}
      />
    );

    const input = screen.getByLabelText("Minimum expected profit") as HTMLInputElement;
    expect(input.value).toBe("5");
    expect(screen.getByText("bps")).toBeTruthy();
    expect(description(input)).toBe(`Unit: bps. ${FIELD_HELP.min_score_bps}`);
    expect(screen.queryByRole("tooltip")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Help: Minimum expected profit" }));
    expect(screen.getByRole("tooltip").textContent).toBe(FIELD_HELP.min_score_bps);
  });

  it("shows a short inline note only where zero has a special meaning", () => {
    render(
      <SettingsFieldGrid
        fields={["portfolio_usd", "min_volume_24h"]}
        draft={{ portfolio_usd: "0", min_volume_24h: "100" }}
        idPrefix="t"
        onChange={vi.fn()}
      />
    );

    expect(description(screen.getByLabelText("Total account budget"))).toContain("0 = off");
    expect(screen.getAllByText(/^0 = /)).toHaveLength(1);
  });

  it("edits a fraction as a percentage and stores the 0–1 value", () => {
    const onChange = vi.fn();
    render(
      <SettingsFieldGrid
        fields={["max_position_pct"]}
        draft={{ max_position_pct: "0.2" }}
        idPrefix="t"
        onChange={onChange}
      />
    );

    const input = screen.getByLabelText("Max share per deal") as HTMLInputElement;
    expect(input.value).toBe("20");
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { value: "35" } });
    expect(onChange).toHaveBeenCalledWith("max_position_pct", "0.35");
  });

  it("offers 0–5 for auto-deleverage risk", () => {
    const onChange = vi.fn();
    render(
      <SettingsFieldGrid
        fields={["max_entry_adl_level"]}
        draft={{ max_entry_adl_level: "3" }}
        idPrefix="t"
        onChange={onChange}
      />
    );

    const select = screen.getByRole("combobox", { name: "Max auto-deleverage risk" });
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "0",
      "1",
      "2",
      "3",
      "4",
      "5",
    ]);
    fireEvent.change(select, { target: { value: "0" } });
    expect(onChange).toHaveBeenCalledWith("max_entry_adl_level", "0");
  });

  it("renders booleans as switches", () => {
    const onChange = vi.fn();
    render(
      <SettingsFieldGrid
        fields={["require_isolated_margin"]}
        draft={{ require_isolated_margin: true }}
        idPrefix="t"
        onChange={onChange}
      />
    );

    fireEvent.click(screen.getByRole("switch", { name: "Use isolated margin only" }));
    expect(onChange).toHaveBeenCalledWith("require_isolated_margin", false);
  });

  it("shows a validation error next to an invalid field", () => {
    render(
      <SettingsFieldGrid
        fields={["min_score_bps"]}
        draft={{ min_score_bps: "" }}
        idPrefix="t"
        onChange={vi.fn()}
      />
    );

    const input = screen.getByLabelText("Minimum expected profit");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(description(input)).toContain("Enter a valid number.");
  });
});
