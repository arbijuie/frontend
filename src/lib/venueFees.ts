import type { StatusResponse } from "../api/types";

export const LIVE_FEE_VENUES = [
  "hyperliquid",
  "aster",
  "extended",
  "lighter",
  "bybit",
] as const;

export type LiveFeeVenue = (typeof LIVE_FEE_VENUES)[number];

export type VenueFeeItem = NonNullable<StatusResponse["venue_fees"]>[string];

const VENUE_LABELS: Record<LiveFeeVenue, string> = {
  hyperliquid: "Hyperliquid",
  aster: "Aster",
  extended: "Extended",
  lighter: "Lighter",
  bybit: "Bybit",
};

export function venueFeeLabel(venue: string): string {
  return VENUE_LABELS[venue as LiveFeeVenue] ?? venue;
}

export function formatFeePercent(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }
  return `${value.toLocaleString()} %`;
}

export function liveTakerFeeText(item: VenueFeeItem | undefined): string {
  if (!item || item.source_state !== "real_rest") {
    return "No live fee this pass";
  }
  if (item.live_taker_fee_per_side !== null && item.live_taker_fee_per_side !== undefined) {
    return formatFeePercent(item.live_taker_fee_per_side);
  }
  if (
    item.live_taker_fee_min !== null &&
    item.live_taker_fee_min !== undefined &&
    item.live_taker_fee_max !== null &&
    item.live_taker_fee_max !== undefined
  ) {
    if (item.live_taker_fee_min === item.live_taker_fee_max) {
      return formatFeePercent(item.live_taker_fee_min);
    }
    return `${formatFeePercent(item.live_taker_fee_min)} – ${formatFeePercent(item.live_taker_fee_max)}`;
  }
  return "No live fee this pass";
}

export function feeSourceText(item: VenueFeeItem | undefined): string {
  if (!item) {
    return "unavailable";
  }
  if (item.source_state === "real_rest") {
    return item.coverage === "partial" ? "real_rest (partial coverage)" : "real_rest";
  }
  if (item.source_state === "config") {
    return "config fallback";
  }
  return item.source_state;
}

export function missingFeeCauseText(item: VenueFeeItem | undefined): string {
  const causes = item?.missing_real_fee_causes ?? {};
  const entries = Object.entries(causes);
  if (entries.length === 0) {
    return "None";
  }
  return entries.map(([cause, count]) => `${cause} (${count})`).join(", ");
}
