import type { OpportunityItem, OpportunityStatus } from "../api/types";
import { OPPORTUNITY_STRATEGY_LABEL } from "../api/opportunities";
import { dealVenues } from "./dealFormat";
import { isDangerPrice } from "./dealsSummary";

export interface CombinedDeal {
  key: string;
  symbol: string;
  long: string;
  short: string;
  /** Strategy row whose % / year the card shows. */
  item: OpportunityItem;
  members: OpportunityItem[];
  status: OpportunityStatus;
  strategies: string[];
  allBlocked: boolean;
}

const STATUS_RANK: Record<OpportunityStatus, number> = {
  ready: 0,
  watching: 1,
  blocked: 2,
};

export function pairKey(item: Pick<OpportunityItem, "symbol" | "legs">): string {
  const { long, short } = dealVenues(item);
  return `${item.symbol}|${long}|${short}`;
}

export function strategyName(item: Pick<OpportunityItem, "strategy_type">): string {
  const type = item.strategy_type;
  if (!type) return "Deal";
  return OPPORTUNITY_STRATEGY_LABEL[type] ?? type;
}

function betterIncome(a: OpportunityItem, b: OpportunityItem): OpportunityItem {
  return (b.funding_diff_apr ?? 0) > (a.funding_diff_apr ?? 0) ? b : a;
}

/**
 * One card per coin and venue pair. Income is the best % / year among Ready
 * strategies, otherwise the best among Watching. Strategy stays named inside.
 */
export function combineDeals(items: readonly OpportunityItem[]): CombinedDeal[] {
  const groups = new Map<string, OpportunityItem[]>();
  for (const item of items) {
    const key = pairKey(item);
    const list = groups.get(key);
    if (list) list.push(item);
    else groups.set(key, [item]);
  }

  const combined: CombinedDeal[] = [];
  for (const [key, members] of groups) {
    const ready = members.filter((item) => item.status === "ready");
    const watching = members.filter((item) => item.status === "watching");
    const pool = ready.length > 0 ? ready : watching.length > 0 ? watching : members;
    const item = pool.reduce(betterIncome);
    const { long, short } = dealVenues(item);
    const status: OpportunityStatus =
      ready.length > 0 ? "ready" : watching.length > 0 ? "watching" : "blocked";
    combined.push({
      key,
      symbol: item.symbol,
      long,
      short,
      item: { ...item, status },
      members,
      status,
      strategies: Array.from(new Set(members.map(strategyName))),
      allBlocked: members.every((member) => member.status === "blocked"),
    });
  }

  return combined.sort((a, b) => {
    const statusDelta = STATUS_RANK[a.status] - STATUS_RANK[b.status];
    if (statusDelta !== 0) return statusDelta;
    return (b.item.funding_diff_apr ?? 0) - (a.item.funding_diff_apr ?? 0);
  });
}

/** Trader list: all-Blocked pairs stay off. Danger-price pairs stay off unless experts ask. */
export function traderCombinedDeals(combined: readonly CombinedDeal[]): CombinedDeal[] {
  return combined.filter((deal) => !deal.allBlocked && !isDangerPrice(deal.item));
}

export function blockedCombinedDeals(combined: readonly CombinedDeal[]): CombinedDeal[] {
  return combined.filter((deal) => deal.allBlocked);
}

/** Wrong-token pairs that are not all-Blocked. Keep them off the trader list, not in Blocked. */
export function dangerPriceCombinedDeals(combined: readonly CombinedDeal[]): CombinedDeal[] {
  return combined.filter((deal) => !deal.allBlocked && isDangerPrice(deal.item));
}

export function pickDealForPage(
  items: readonly OpportunityItem[],
  symbol: string,
  long: string,
  short: string
): CombinedDeal | null {
  const matches = items.filter((item) => {
    const venues = dealVenues(item);
    return item.symbol === symbol && venues.long === long && venues.short === short;
  });
  if (matches.length === 0) return null;
  return combineDeals(matches)[0] ?? null;
}

function isMissingFeeCode(code: string): boolean {
  return code === "real_fee_unavailable" || code === "venue_fee_source_not_integrated";
}

export function missingFeeWarning(item: OpportunityItem): string | null {
  const codes = new Set((item.reasons ?? []).map((reason) => reason.code as string));
  if (![...codes].some(isMissingFeeCode)) {
    return null;
  }
  const { long, short } = dealVenues(item);
  const venues = [long, short];
  if (venues.includes("aster")) {
    return "Aster fee data is missing. The Aster wallet deposit is still waiting.";
  }
  const named = venues
    .filter((venue) => venue && venue !== "unknown")
    .map((venue) => venue.charAt(0).toUpperCase() + venue.slice(1));
  if (named.length === 1) return `${named[0]} fee data is missing`;
  if (named.length > 1) return `${named.join(" and ")} fee data is missing`;
  return "Fee data is missing";
}

export function payoffTrustworthy(item: OpportunityItem): boolean {
  if (missingFeeWarning(item)) return false;
  // Payoff after costs is min_profitable_hours. hours_to_breakeven is only the
  // unfavourable entry-gap recovery, and the API leaves it null when that gap
  // is already in the trader's favour.
  if (item.min_profitable_hours == null || !Number.isFinite(item.min_profitable_hours)) {
    return false;
  }
  if (!Number.isFinite(item.funding_diff_apr) || !Number.isFinite(item.total_cost_bps)) {
    return false;
  }
  const holdHours = item.effective_hold_hours;
  if (holdHours == null || !Number.isFinite(holdHours) || holdHours <= 0) return false;
  return true;
}
