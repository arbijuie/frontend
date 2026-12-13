import { fireEvent, render } from "@testing-library/react";

import CoinLogo from "./CoinLogo";

const logoOf = (container: HTMLElement) => container.firstElementChild as HTMLElement;

describe("CoinLogo", () => {
  it("shows the first letter until the logo loads", () => {
    const { container } = render(<CoinLogo symbol="kPEPE" />);
    const logo = logoOf(container);
    const image = container.querySelector("img")!;

    expect(logo.dataset.letter).toBe("P");
    expect(logo.className).not.toContain("loaded");
    expect(image.getAttribute("src")).toBe("https://app.hyperliquid.xyz/coins/PEPE.svg");

    fireEvent.load(image);
    expect(logo.className).toContain("loaded");
  });

  it("keeps the letter when the logo cannot be loaded, and retries for another coin", () => {
    const { container, rerender } = render(<CoinLogo symbol="NOPE" />);
    fireEvent.error(container.querySelector("img")!);
    expect(container.querySelector("img")).toBeNull();
    expect(logoOf(container).dataset.letter).toBe("N");

    rerender(<CoinLogo symbol="BTC" />);
    expect(container.querySelector("img")?.getAttribute("src")).toContain("/BTC.svg");
  });

  it("does not request a logo when the coin identity is uncertain", () => {
    const { container } = render(<CoinLogo symbol="BTC" uncertain />);
    expect(container.querySelector("img")).toBeNull();
    expect(logoOf(container).dataset.letter).toBe("B");
  });

  it("is hidden from assistive technology", () => {
    const { container } = render(<CoinLogo symbol="BTC" />);
    expect(logoOf(container).getAttribute("aria-hidden")).toBe("true");
  });
});
