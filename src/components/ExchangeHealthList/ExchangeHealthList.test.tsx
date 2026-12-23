import { render, screen } from "@testing-library/react";
import ExchangeHealthList from "./ExchangeHealthList";

describe("ExchangeHealthList", () => {
  it("renders active screener exchanges when provided", () => {
    render(
      <ExchangeHealthList
        exchangeStatus={{ hyperliquid: true, lighter: true }}
        activeExchanges={["hyperliquid", "lighter", "aster", "bybit"]}
      />
    );

    expect(screen.getByText("hyperliquid")).toBeTruthy();
    expect(screen.getByText("lighter")).toBeTruthy();
    expect(screen.getByText("aster")).toBeTruthy();
    expect(screen.getByText("bybit")).toBeTruthy();
    expect(screen.queryByText("extended")).toBeNull();
  });

  it("uses exchangeStatus keys when active scope is absent", () => {
    render(<ExchangeHealthList exchangeStatus={{ hyperliquid: true, lighter: true }} />);

    expect(screen.getByText("hyperliquid")).toBeTruthy();
    expect(screen.getByText("lighter")).toBeTruthy();
    expect(screen.queryByText("aster")).toBeNull();
  });

  it("shows unknown state for exchanges missing in payload", () => {
    render(
      <ExchangeHealthList
        exchangeStatus={{ hyperliquid: true, lighter: true }}
        activeExchanges={["hyperliquid", "lighter", "aster"]}
      />
    );

    const unknownLabels = screen.getAllByText("unknown");
    expect(unknownLabels.length).toBeGreaterThan(0);
  });
});
