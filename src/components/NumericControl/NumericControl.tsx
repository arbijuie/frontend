import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import styles from "./NumericControl.module.scss";

export interface NumericControlMeta {
  /** Increment/decrement amount for steppers and slider ticks. */
  step: number;
  min: number;
  max: number;
  /** When true, show a range slider alongside steppers. */
  slider?: boolean;
  /** Display decimals (default inferred from step). */
  decimals?: number;
}

interface NumericControlProps {
  id: string;
  label: string;
  help?: string;
  value: number;
  meta: NumericControlMeta;
  disabled?: boolean;
  overridden?: boolean;
  "aria-describedby"?: string;
  onCommit: (next: number) => void;
}

function decimalsForStep(step: number, explicit?: number): number {
  if (explicit !== undefined) return explicit;
  if (!Number.isFinite(step) || Number.isInteger(step)) return 0;
  const text = String(step);
  const dot = text.indexOf(".");
  return dot === -1 ? 0 : text.length - dot - 1;
}

function clampRound(value: number, meta: NumericControlMeta): number {
  const decimals = decimalsForStep(meta.step, meta.decimals);
  const clamped = Math.min(meta.max, Math.max(meta.min, value));
  const factor = 10 ** decimals;
  return Math.round(clamped * factor) / factor;
}

function formatValue(value: number, meta: NumericControlMeta): string {
  const decimals = decimalsForStep(meta.step, meta.decimals);
  return clampRound(value, meta).toFixed(decimals);
}

/**
 * Touch-friendly numeric editor: − / + steppers, optional range slider, and a number field.
 * Steppers and the slider commit immediately; the number field commits on blur or Enter.
 */
const NumericControl = ({
  id,
  label,
  help,
  value,
  meta,
  disabled = false,
  overridden = false,
  "aria-describedby": ariaDescribedBy,
  onCommit,
}: NumericControlProps) => {
  const helpId = help ? `${id}-help` : undefined;
  const describedBy = [ariaDescribedBy, helpId].filter(Boolean).join(" ") || undefined;
  const decimals = decimalsForStep(meta.step, meta.decimals);
  const [text, setText] = useState(() => formatValue(value, meta));
  const [syncedValue, setSyncedValue] = useState(value);

  // Keep the text field in sync when the parent value changes (preset apply / refetch).
  if (value !== syncedValue) {
    setSyncedValue(value);
    setText(formatValue(value, meta));
  }

  const commit = (raw: number) => {
    if (!Number.isFinite(raw)) return;
    const next = clampRound(raw, meta);
    if (next !== value) {
      onCommit(next);
    } else {
      setText(formatValue(value, meta));
    }
  };

  const nudge = (direction: -1 | 1) => {
    commit(value + direction * meta.step);
  };

  const commitText = () => {
    const next = Number(text);
    if (!Number.isFinite(next)) {
      setText(formatValue(value, meta));
      return;
    }
    commit(next);
  };

  return (
    <div className={styles.field}>
      <div className={styles.labelRow}>
        <label htmlFor={id} className={styles.label}>
          {label}
        </label>
        {overridden && (
          <span className={styles.overrideBadge} title="Manual override of the style preset">
            Custom
          </span>
        )}
      </div>

      <div className={styles.controls}>
        <button
          type="button"
          className={styles.stepButton}
          aria-label={`Decrease ${label}`}
          disabled={disabled || value <= meta.min}
          onClick={() => nudge(-1)}
        >
          <Minus aria-hidden="true" size={16} />
        </button>
        <input
          id={id}
          className={styles.numberInput}
          type="number"
          inputMode="decimal"
          step={meta.step}
          min={meta.min}
          max={meta.max}
          value={text}
          disabled={disabled}
          aria-describedby={describedBy}
          onChange={(event) => setText(event.target.value)}
          onBlur={commitText}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              commitText();
              (event.target as HTMLInputElement).blur();
            }
          }}
        />
        <button
          type="button"
          className={styles.stepButton}
          aria-label={`Increase ${label}`}
          disabled={disabled || value >= meta.max}
          onClick={() => nudge(1)}
        >
          <Plus aria-hidden="true" size={16} />
        </button>
      </div>

      {meta.slider && (
        <input
          className={styles.slider}
          type="range"
          aria-label={`${label} slider`}
          min={meta.min}
          max={meta.max}
          step={meta.step}
          value={clampRound(value, meta)}
          disabled={disabled}
          onChange={(event) => onCommit(clampRound(Number(event.target.value), meta))}
        />
      )}

      {help && (
        <p id={helpId} className={styles.help}>
          {help}
        </p>
      )}
      <p className={styles.rangeHint}>
        {meta.min.toLocaleString("en-US", { maximumFractionDigits: decimals })} –{" "}
        {meta.max.toLocaleString("en-US", { maximumFractionDigits: decimals })} · step {meta.step}
      </p>
    </div>
  );
};

export default NumericControl;
