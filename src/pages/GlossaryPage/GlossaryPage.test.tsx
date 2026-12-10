import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import GlossaryPage from "./GlossaryPage";
import { PLAIN_REASON_ENTRIES } from "../../lib/plainReasons";

describe("GlossaryPage", () => {
  it("lists the plain phrases from the screener reason map and calls no API", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    render(
      <MemoryRouter>
        <GlossaryPage />
      </MemoryRouter>
    );

    expect(screen.getByRole("heading", { level: 1, name: "Glossary" })).toBeTruthy();
    expect(document.title).toBe("Glossary · Arbijuie");
    const table = screen.getByRole("table", { name: "Plain phrases" });
    const rows = within(table).getAllByRole("row").slice(1);
    expect(
      rows.map((row) => [
        row.querySelector("code")?.textContent,
        within(row).getByRole("cell").textContent,
      ])
    ).toEqual(PLAIN_REASON_ENTRIES.map(({ code, phrase }) => [code, phrase]));
    expect(screen.queryByText("Possible wrong token")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
