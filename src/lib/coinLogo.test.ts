import { baseCoin, coinLogoUrl } from "./coinLogo";

describe("coinLogo", () => {
  it.each([
    ["BTC", "BTC"],
    ["kPEPE", "PEPE"],
    ["KAITO", "KAITO"],
    [" ETH ", "ETH"],
  ])("maps %s to the coin %s", (symbol, coin) => {
    expect(baseCoin(symbol)).toBe(coin);
  });

  it("builds a logo address for a plain ticker", () => {
    expect(coinLogoUrl("kPEPE")).toBe("https://app.hyperliquid.xyz/coins/PEPE.svg");
  });

  it.each(["", "../BTC", "BTC/USDC", "xyz:TSLA"])("has no logo address for %j", (symbol) => {
    expect(coinLogoUrl(symbol)).toBeNull();
  });
});
