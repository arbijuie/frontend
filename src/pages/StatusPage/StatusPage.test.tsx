import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import StatusPage from "./StatusPage";

describe("StatusPage", () => {
  it("sends the former Health address to the Deals trust block", () => {
    render(
      <MemoryRouter initialEntries={["/status"]}>
        <Routes>
          <Route path="/status" element={<StatusPage />} />
          <Route path="/" element={<h1>Deals</h1>} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByRole("heading", { level: 1, name: "Deals" })).toBeTruthy();
  });
});
