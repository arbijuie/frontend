import { useId, useRef, type ReactNode } from "react";
import { useModalKeyboard } from "../../hooks/useModalKeyboard";
import styles from "./RealMoneyConfirm.module.scss";

const REAL_MONEY_RISKS = [
  "This uses real money from your exchange accounts. It is not practice mode.",
  "You can lose money. Prices can move against you before both sides are filled.",
  "Payout rates can flip, so expected income is not guaranteed.",
  "An exchange can fail, freeze withdrawals or close your position.",
  "Only use money you can afford to lose.",
];

export interface RealMoneyLimit {
  label: string;
  value: string;
}

interface Props {
  /** What the trader is about to do, e.g. "open this deal" or "let the bot open deals". */
  action: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Limits repeated on the sheet (deal size, correlated cap, minimum income, or the open). */
  limits?: readonly RealMoneyLimit[];
  /** Sheet confirm. When set, the warning becomes the real-money sheet. */
  onUseRealMoney?: () => void;
  /** Sheet cancel. Closes without using real money. */
  onStayInTestMode?: () => void;
  pending?: boolean;
  /** Further gate besides the checkbox, such as a failed safety check. */
  confirmEnabled?: boolean;
}

function RealMoneySheetDialog({
  titleId,
  pending,
  onDismiss,
  children,
}: {
  titleId: string;
  pending: boolean;
  onDismiss?: () => void;
  children: ReactNode;
}) {
  const sheetRef = useRef<HTMLElement>(null);
  const { backdropProps } = useModalKeyboard({
    containerRef: sheetRef,
    onClose: () => {
      if (!pending) onDismiss?.();
    },
  });

  return (
    <div className={styles.overlay} {...backdropProps}>
      <section
        ref={sheetRef}
        className={`${styles.box} ${styles.sheet}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        {children}
      </section>
    </div>
  );
}

/** Explicit confirmation shown whenever an action would trade real money. */
const RealMoneyConfirm = ({
  action,
  checked,
  onChange,
  limits,
  onUseRealMoney,
  onStayInTestMode,
  pending = false,
  confirmEnabled = true,
}: Props) => {
  const id = useId();
  const titleId = useId();
  const isSheet = onUseRealMoney !== undefined || onStayInTestMode !== undefined;
  const body = (
    <>
      <h3 id={titleId} className={styles.title}>
        Real money — read before you {action}
      </h3>
      {limits && limits.length > 0 && (
        <dl className={styles.limits}>
          {limits.map((limit) => (
            <div key={limit.label}>
              <dt>{limit.label}</dt>
              <dd>{limit.value}</dd>
            </div>
          ))}
        </dl>
      )}
      <ul className={styles.list}>
        {REAL_MONEY_RISKS.map((risk) => (
          <li key={risk}>{risk}</li>
        ))}
      </ul>
      <label className={styles.check} htmlFor={id}>
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
        />
        {isSheet
          ? "I understand the risks"
          : `I understand the risks and want to ${action} with real money.`}
      </label>
      {isSheet && (
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.confirm}
            disabled={!checked || pending || !confirmEnabled}
            onClick={onUseRealMoney}
          >
            Use real money
          </button>
          <button
            type="button"
            className={styles.stay}
            disabled={pending}
            onClick={onStayInTestMode}
          >
            Stay in test mode
          </button>
        </div>
      )}
    </>
  );

  if (!isSheet) {
    return (
      <section className={styles.box} aria-label="Real money warning">
        {body}
      </section>
    );
  }

  return (
    <RealMoneySheetDialog titleId={titleId} pending={pending} onDismiss={onStayInTestMode}>
      {body}
    </RealMoneySheetDialog>
  );
};

export default RealMoneyConfirm;
