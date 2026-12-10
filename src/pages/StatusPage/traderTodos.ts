import type { HealthSummary } from "../../lib/healthSummary";
import { plainReason } from "../../lib/plainReasons";
import type { TradingOpenGate } from "../../lib/tradingOpenGate";

const FEE_TODO = plainReason({
  code: "real_fee_unavailable",
  message: "Fee data is missing",
});

function lead(text: string): string {
  return text.split(/[.!]/)[0].trim().toLowerCase();
}

function duplicates(existing: string, next: string): boolean {
  if (existing === next) return true;
  const left = lead(existing);
  const right = lead(next);
  return left.length > 0 && (left.startsWith(right) || right.startsWith(left));
}

/**
 * Trader to-do rows from the health light and the trading-open gate.
 * Missing fee data uses the same plain reason the rest of the app shows.
 */
export function traderTodos(
  summary: HealthSummary | null,
  gate: TradingOpenGate,
  missingFeeData: boolean,
): string[] {
  const items: string[] = [];
  if (missingFeeData) items.push(FEE_TODO);
  if (gate.reason !== "status_loading" && gate.message) items.push(gate.message);
  if (summary && summary.level !== "ok") {
    for (const detail of summary.details) {
      if (items.some((item) => duplicates(item, detail))) continue;
      items.push(detail);
    }
  }
  return items;
}
