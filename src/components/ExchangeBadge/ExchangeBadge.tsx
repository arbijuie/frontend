import styles from "./ExchangeBadge.module.scss";
import { KNOWN_EXCHANGES, type KnownExchange } from "../../lib/exchanges";

// Historical deals can still name Binance. It is not an active prototype venue.
const DISPLAY_EXCHANGES = [...KNOWN_EXCHANGES, "binance"] as const;

type ExchangeKey = KnownExchange | "binance" | "unknown";

function resolveExchangeKey(exchange: string): ExchangeKey {
  const normalized = exchange.toLowerCase();
  const match = DISPLAY_EXCHANGES.find((key) => key === normalized);
  return match ?? "unknown";
}

const ExchangeBadge = ({ exchange }: { exchange: string }) => {
  const key = resolveExchangeKey(exchange);
  return <span className={`${styles.badge} ${styles[key]}`}>{exchange}</span>;
};

export default ExchangeBadge;
