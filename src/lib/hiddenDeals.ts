import type { OpportunityItem } from "../api/types";
import { dealVenues } from "./dealFormat";

export interface ParsedDealKey {
  symbol: string;
  long: string;
  short: string;
}

/**
 * Canonical per-user key identifying a deal across lists and settings (`SYMBOL:long:short`).
 * Matches the backend `normalize_hidden_deal_key` format.
 */
export function dealKey(symbol: string, longExchange: string, shortExchange: string): string {
  return `${symbol.trim().toUpperCase()}:${longExchange.trim().toLowerCase()}:${shortExchange
    .trim()
    .toLowerCase()}`;
}

export function opportunityDealKey(item: OpportunityItem): string {
  const venues = dealVenues(item);
  return dealKey(item.symbol, venues.long, venues.short);
}

export function parseDealKey(key: string): ParsedDealKey | null {
  const parts = key.trim().split(":");
  if (parts.length !== 3) return null;
  const [symbol, long, short] = parts.map((part) => part.trim());
  if (!symbol || !long || !short) return null;
  return {
    symbol: symbol.toUpperCase(),
    long: long.toLowerCase(),
    short: short.toLowerCase(),
  };
}

export function isDealHidden(
  hiddenDeals: readonly string[] | null | undefined,
  key: string
): boolean {
  if (!hiddenDeals || hiddenDeals.length === 0) return false;
  const parsed = parseDealKey(key);
  const canonical = parsed ? dealKey(parsed.symbol, parsed.long, parsed.short) : key.trim();
  return hiddenDeals.some((entry) => {
    const entryParsed = parseDealKey(entry);
    const entryCanonical = entryParsed
      ? dealKey(entryParsed.symbol, entryParsed.long, entryParsed.short)
      : entry.trim();
    return entryCanonical === canonical;
  });
}

export function filterHiddenDeals<T extends OpportunityItem>(
  items: readonly T[],
  hiddenDeals: readonly string[] | null | undefined
): T[] {
  if (!hiddenDeals || hiddenDeals.length === 0) return [...items];
  const hiddenSet = new Set(
    hiddenDeals.map((entry) => {
      const parsed = parseDealKey(entry);
      return parsed ? dealKey(parsed.symbol, parsed.long, parsed.short) : entry.trim();
    })
  );
  return items.filter((item) => !hiddenSet.has(opportunityDealKey(item)));
}

export function addHiddenDeal(
  hiddenDeals: readonly string[] | null | undefined,
  key: string
): string[] {
  const parsed = parseDealKey(key);
  const canonical = parsed ? dealKey(parsed.symbol, parsed.long, parsed.short) : key.trim();
  const current = hiddenDeals ?? [];
  if (isDealHidden(current, canonical)) {
    return [...current];
  }
  return [...current, canonical];
}

export function removeHiddenDeal(
  hiddenDeals: readonly string[] | null | undefined,
  key: string
): string[] {
  const parsed = parseDealKey(key);
  const canonical = parsed ? dealKey(parsed.symbol, parsed.long, parsed.short) : key.trim();
  return (hiddenDeals ?? []).filter((entry) => {
    const entryParsed = parseDealKey(entry);
    const entryCanonical = entryParsed
      ? dealKey(entryParsed.symbol, entryParsed.long, entryParsed.short)
      : entry.trim();
    return entryCanonical !== canonical;
  });
}
