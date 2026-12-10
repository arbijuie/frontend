import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import EmptyState from "./EmptyState";

describe("EmptyState", () => {
  it("links to health when an action is set", () => {
    render(
      <MemoryRouter>
        <EmptyState
          title="No deals ready yet"
          description="2 on watch. Real fee data is missing for this exchange."
          actionHref="/status"
          actionLabel="Check health"
        />
      </MemoryRouter>
    );

    expect(screen.getByText("No deals ready yet")).toBeTruthy();
    expect(screen.getByText(/2 on watch/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Check health" }).getAttribute("href")).toBe("/status");
  });
});
