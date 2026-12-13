import { useState } from "react";
import styles from "./CoinLogo.module.scss";
import { baseCoin, coinLogoUrl } from "../../lib/coinLogo";

interface CoinLogoProps {
  symbol: string;
  /** Set when the two venues may list different coins: a logo would claim an identity we doubt. */
  uncertain?: boolean;
}

/**
 * Decorative coin logo, sized to the text it sits in. Always render the symbol next to it.
 * Shows the coin's first letter until the logo loads, and keeps it when there is no logo.
 */
const CoinLogo = ({ symbol, uncertain = false }: CoinLogoProps) => {
  const url = uncertain ? null : coinLogoUrl(symbol);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const loaded = url !== null && loadedUrl === url;

  return (
    <span
      className={`${styles.logo} ${loaded ? styles.loaded : ""}`}
      data-letter={baseCoin(symbol).charAt(0)}
      aria-hidden="true"
    >
      {url !== null && failedUrl !== url && (
        <img
          key={url}
          className={styles.image}
          src={url}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setLoadedUrl(url)}
          onError={() => setFailedUrl(url)}
        />
      )}
    </span>
  );
};

export default CoinLogo;
