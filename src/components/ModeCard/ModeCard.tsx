import { useId } from "react";
import { Link } from "react-router-dom";
import styles from "./ModeCard.module.scss";
import { RISK_LABEL, type ProductMode, type ThresholdFact } from "../../lib/productModes";

interface ModeCardProps {
  mode: ProductMode;
  /** Live thresholds of the mode's preset; omitted on the product page. */
  thresholds?: ThresholdFact[];
  /** Apply / select controls on the Settings page; omitted on the product page. */
  action?: {
    isActive: boolean;
    isApplying: boolean;
    isDisabled: boolean;
    onApply: () => void;
    /** Button label while idle; defaults to `Apply {label} mode`. */
    applyLabel?: string;
    /** Status text while this mode is the active/draft choice. */
    activeLabel?: string;
  };
  /** Where the mode can be chosen; the product page points every card at Settings. */
  link?: {
    to: string;
    label: string;
  };
  headingLevel?: 2 | 3;
}

/** One product mode: what it is for, what it trades off, and the preset it applies. */
const ModeCard = ({ mode, thresholds, action, link, headingLevel = 3 }: ModeCardProps) => {
  const titleId = useId();
  const Heading = headingLevel === 2 ? "h2" : "h3";

  return (
    <article
      className={`${styles.card} ${action?.isActive ? styles.active : ""}`}
      aria-labelledby={titleId}
    >
      <div className={styles.topRow}>
        <Heading id={titleId} className={styles.name}>
          {mode.label}
        </Heading>
        <span className={`${styles.risk} ${styles[mode.risk]}`}>{RISK_LABEL[mode.risk]}</span>
      </div>
      <p className={styles.preset}>
        Runtime preset <code>{mode.preset}</code>
      </p>
      <p className={styles.summary}>{mode.summary}</p>

      <dl className={styles.tradeoffs}>
        <div>
          <dt>Best for</dt>
          <dd>{mode.bestFor}</dd>
        </div>
        <div>
          <dt>You gain</dt>
          <dd>{mode.gains}</dd>
        </div>
        <div>
          <dt>You give up</dt>
          <dd>{mode.costs}</dd>
        </div>
      </dl>

      {thresholds && thresholds.length > 0 && (
        <dl className={styles.thresholds} aria-label={`${mode.label} thresholds`}>
          {thresholds.map(({ label, value }) => (
            <div key={label} className={styles.thresholdRow}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}

      {action &&
        (action.isActive ? (
          <p className={styles.activeNote} role="status">
            {action.activeLabel ?? "Currently active"}
          </p>
        ) : (
          <button
            type="button"
            className={styles.applyButton}
            onClick={action.onApply}
            disabled={action.isDisabled}
            aria-busy={action.isApplying}
          >
            {action.isApplying
              ? "Applying..."
              : (action.applyLabel ?? `Apply ${mode.label} mode`)}
          </button>
        ))}

      {link && (
        <Link className={styles.link} to={link.to} aria-label={`${link.label}: ${mode.label}`}>
          {link.label}
        </Link>
      )}
    </article>
  );
};

export default ModeCard;
