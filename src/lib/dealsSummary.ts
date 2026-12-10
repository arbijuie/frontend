import type { OpportunityItem } from "../api/types";
import { checkPrices } from "./priceCheck";
import { plainReason } from "./plainReasons";

/**
 * Wrong-token pairs (price gap over 20%, including a 3× price) stay in the
 * payload so the deal route can still open them, but they are not listed.
 */
export function isDangerPrice(item: OpportunityItem): boolean {
  const longVenue = item.legs?.find((leg) => leg.side === "long")?.venue;
  const shortVenue = item.legs?.find((leg) => leg.side === "short")?.venue;
  const micro = item.microstructure_by_exchange;
  return (
    checkPrices(
      longVenue ? micro?.[longVenue]?.mid : undefined,
      shortVenue ? micro?.[shortVenue]?.mid : undefined,
      item.basis_bps,
      item.strategy_type
    ).level === "danger"
  );
}

export function excludeDangerPrices(items: readonly OpportunityItem[]): OpportunityItem[] {
  return items.filter((item) => !isDangerPrice(item));
}

/** The single most common plain reason among deals that are not ready. */
export function topPlainReason(items: readonly OpportunityItem[]): string | null {
  const counts = new Map<string, number>();
  for (const item of items) {
    if (item.status === "ready") continue;
    const seen = new Set<string>();
    for (const reason of item.reasons ?? []) {
      const text = plainReason(reason).trim();
      if (!text || seen.has(text)) continue;
      seen.add(text);
      counts.set(text, (counts.get(text) ?? 0) + 1);
    }
  }
  let best: string | null = null;
  let bestCount = 0;
  for (const [text, count] of counts) {
    if (count > bestCount) {
      best = text;
      bestCount = count;
    }
  }
  return best;
}

/** Empty Deals copy: how many we are watching, and one reason. */
export function emptyDealsCopy(
  items: readonly OpportunityItem[],
  reason?: string
): { title: string; description: string } {
  const watching = items.filter((item) => item.status === "watching").length;
  const why = (reason ?? topPlainReason(items) ?? "Nothing is ready to open yet").trim();
  const sentence = why.endsWith(".") ? why : `${why}.`;
  return {
    title: "No deals ready yet",
    description: `${watching} on watch. ${sentence}`,
  };
}

/** One plain sentence summarising the deals list for new traders. */
export function dealsSummary(items: OpportunityItem[]): string {
  const ready = items.filter((i) => i.status === "ready").length;
  const watching = items.filter((i) => i.status === "watching").length;
  const blocked = items.filter((i) => i.status === "blocked").length;
  const lead =
    ready === 0
      ? "No deals are ready to open right now."
      : `${ready} ${ready === 1 ? "deal is" : "deals are"} ready to open.`;
  return `${lead} ${watching} on watch, ${blocked} blocked.`;
}
