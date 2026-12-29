import { useEffect, useId, useRef } from "react";
import styles from "./ConfigDiffPreview.module.scss";
import type { DiffRow } from "../../lib/configDraft";
import { fieldLabel, formatSettingValue } from "../../lib/settingsLabels";

interface ConfigDiffPreviewProps {
  rows: DiffRow[];
  persist: boolean;
  fieldLabels: Record<string, string>;
  onConfirm: () => void;
  onCancel: () => void;
  submitting: boolean;
}

const ConfigDiffPreview = ({
  rows,
  persist,
  fieldLabels,
  onConfirm,
  onCancel,
  submitting,
}: ConfigDiffPreviewProps) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    panelRef.current?.focus();
  }, []);

  return (
    <div
      ref={panelRef}
      className={styles.panel}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !submitting) {
          event.stopPropagation();
          onCancel();
        }
      }}
    >
      <div id={titleId} className={styles.title}>
        Preview config changes
      </div>
      <div className={styles.persistRow}>
        Save mode:{" "}
        <strong>
          {persist
            ? "On — save permanently (.env)"
            : "Off — this session only (resets on restart)"}
        </strong>
      </div>
      {rows.map((row) => (
        <div key={row.field} className={styles.row}>
          <span>{fieldLabels[row.field] ?? fieldLabel(row.field)}</span>
          <span className={styles.values}>
            <span className={styles.oldValue}>{formatSettingValue(row.oldValue, row.field)}</span>
            <span className={styles.arrow} aria-hidden="true">
              →
            </span>
            <span className={styles.newValue}>{formatSettingValue(row.newValue, row.field)}</span>
          </span>
        </div>
      ))}
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.buttonSecondary}
          onClick={onCancel}
          disabled={submitting}
        >
          Cancel
        </button>
        <button
          type="button"
          className={styles.buttonPrimary}
          onClick={onConfirm}
          disabled={submitting}
        >
          {submitting ? "Saving..." : "Confirm & Save"}
        </button>
      </div>
    </div>
  );
};

export default ConfigDiffPreview;
