import { fireEvent, render, screen } from "@testing-library/react";
import ConfigDiffPreview from "./ConfigDiffPreview";

describe("ConfigDiffPreview", () => {
  it("renders old and new values for each changed field", () => {
    render(
      <ConfigDiffPreview
        rows={[{ field: "min_score_bps", oldValue: 5, newValue: 9 }]}
        persist={true}
        fieldLabels={{ min_score_bps: "Minimum expected profit" }}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
        submitting={false}
      />
    );

    expect(screen.getByText("Minimum expected profit")).toBeTruthy();
    expect(screen.getByText("5 bps")).toBeTruthy();
    expect(screen.getByText("9 bps")).toBeTruthy();
  });

  it("formats boolean values as On/Off text", () => {
    render(
      <ConfigDiffPreview
        rows={[{ field: "require_isolated_margin", oldValue: true, newValue: false }]}
        persist={true}
        fieldLabels={{ require_isolated_margin: "Use isolated margin only" }}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
        submitting={false}
      />
    );

    expect(screen.getByText("On")).toBeTruthy();
    expect(screen.getByText("Off")).toBeTruthy();
    expect(screen.queryByText("true")).toBeNull();
    expect(screen.queryByText("false")).toBeNull();
  });

  it("calls onConfirm and onCancel from their respective buttons", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <ConfigDiffPreview
        rows={[]}
        persist={true}
        fieldLabels={{}}
        onConfirm={onConfirm}
        onCancel={onCancel}
        submitting={false}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: /confirm & save/i }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("disables both buttons while submitting", () => {
    render(
      <ConfigDiffPreview
        rows={[]}
        persist={true}
        fieldLabels={{}}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
        submitting={true}
      />
    );

    expect((screen.getByRole("button", { name: /cancel/i }) as HTMLButtonElement).disabled).toBe(
      true
    );
    expect((screen.getByRole("button", { name: /saving/i }) as HTMLButtonElement).disabled).toBe(
      true
    );
  });

  it("moves focus into the dialog when it opens", () => {
    render(
      <ConfigDiffPreview
        rows={[]}
        persist={true}
        fieldLabels={{}}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
        submitting={false}
      />
    );

    expect(document.activeElement).toBe(
      screen.getByRole("dialog", { name: /preview config changes/i })
    );
  });

  it("calls onCancel when Escape is pressed inside the dialog", () => {
    const onCancel = vi.fn();
    render(
      <ConfigDiffPreview
        rows={[]}
        persist={true}
        fieldLabels={{}}
        onConfirm={vi.fn()}
        onCancel={onCancel}
        submitting={false}
      />
    );

    fireEvent.keyDown(screen.getByRole("dialog", { name: /preview config changes/i }), {
      key: "Escape",
    });

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("ignores Escape while a save is in progress", () => {
    const onCancel = vi.fn();
    render(
      <ConfigDiffPreview
        rows={[]}
        persist={true}
        fieldLabels={{}}
        onConfirm={vi.fn()}
        onCancel={onCancel}
        submitting={true}
      />
    );

    fireEvent.keyDown(screen.getByRole("dialog", { name: /preview config changes/i }), {
      key: "Escape",
    });

    expect(onCancel).not.toHaveBeenCalled();
  });
});
