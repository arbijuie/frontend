const LOGO_BASE_URL = "https://app.hyperliquid.xyz/coins";

/** `kPEPE` is 1000 PEPE in one contract; it is still the PEPE coin. */
export function baseCoin(symbol: string): string {
  return symbol.trim().replace(/^k(?=[A-Z0-9]+$)/, "");
}

/** Logo address for a coin, or null when the symbol is not a plain ticker. */
export function coinLogoUrl(symbol: string): string | null {
  const coin = baseCoin(symbol);
  return /^[A-Z0-9]+$/.test(coin) ? `${LOGO_BASE_URL}/${coin}.svg` : null;
}
