import { useState, type ReactNode } from "react";
import type { Draft } from "../../lib/configDraft";
import { draftErrors } from "../../lib/settingsValidation";
import {
  FIELD_CHOICES,
  fieldHelp,
  fieldLabel,
  fieldUnit,
  fieldZeroNote,
  fromDisplayValue,
  toDisplayValue,
} from "../../lib/settingsLabels";
import type { SettingsMeaningGroup } from "../../lib/settingsModel";
import HelpTooltip from "../HelpTooltip/HelpTooltip";
import Switch from "../Switch/Switch";
import styles from "./SettingsFields.module.scss";

interface NumberInputProps {
  field: string;
  id: string;
  stored: string;
  describedBy?: string;
  invalid: boolean;
  onChange: (field: string, value: string) => void;
}

/**
 * Edits a stored draft value. The typed text is kept locally while it still matches the
 * draft, so intermediate input such as `1.0` survives the percentage conversion.
 */
const NumberInput = ({ field, id, stored, describedBy, invalid, onChange }: NumberInputProps) => {
  const [typed, setTyped] = useState<{ shown: string; stored: string } | null>(null);
  const shown = typed && typed.stored === stored ? typed.shown : toDisplayValue(field, stored);

  return (
    <input
      id={id}
      className={styles.input}
      type="number"
      step="any"
      value={shown}
      aria-describedby={describedBy}
      aria-invalid={invalid || undefined}
      onChange={(e) => {
        const next = e.target.value;
        const nextStored = fromDisplayValue(field, next);
        setTyped({ shown: next, stored: nextStored });
        onChange(field, nextStored);
      }}
    />
  );
};

interface SettingsFieldGridProps {
  fields: readonly string[];
  draft: Draft;
  idPrefix: string;
  onChange: (field: string, value: string | boolean) => void;
  /** Validation errors by field. Defaults to checking the given fields. */
  errors?: Record<string, string>;
  /** Include the raw runbook key in the help tooltip (Shared defaults). */
  showTechnicalName?: boolean;
}

/** Editable runbook fields shared by Display & alerts → Style and Shared defaults. */
export const SettingsFieldGrid = ({
  fields,
  draft,
  idPrefix,
  onChange,
  errors,
  showTechnicalName = false,
}: SettingsFieldGridProps) => {
  const fieldErrors =
    errors ??
    draftErrors(
      draft,
      fields.filter((field) => draft[field] !== undefined)
    );
  return (
    <div className={styles.grid}>
      {fields.map((field) => {
        const value = draft[field];
        if (value === undefined) {
          return null;
        }
        const inputId = `${idPrefix}-${field}`;
        const labelText = fieldLabel(field);
        const help = fieldHelp(field);
        const unit = fieldUnit(field);
        const zeroNote = fieldZeroNote(field);
        const choices = FIELD_CHOICES[field];
        const error = fieldErrors[field];
        const invalid = Boolean(error);
        const tooltipText = showTechnicalName ? `${help ?? labelText} Key: ${field}` : help;
        const unitText = unit?.prefix ?? unit?.suffix;

        const descriptionId = `${inputId}-help`;
        const noteId = `${inputId}-note`;
        const errorId = `${inputId}-error`;
        const describedBy =
          [
            invalid ? errorId : null,
            unitText || help ? descriptionId : null,
            zeroNote ? noteId : null,
          ]
            .filter(Boolean)
            .join(" ") || undefined;

        const tooltip = tooltipText ? (
          <HelpTooltip label={labelText} text={tooltipText} placement="field" />
        ) : null;

        return (
          <div key={inputId} className={styles.field}>
            {typeof value === "boolean" ? (
              <div className={`${styles.labelRow} ${styles.booleanRow}`}>
                <Switch
                  id={inputId}
                  checked={value}
                  aria-describedby={describedBy}
                  onChange={(e) => onChange(field, e.target.checked)}
                />
                <label htmlFor={inputId}>{labelText}</label>
                {tooltip}
              </div>
            ) : (
              <>
                <div className={styles.labelRow}>
                  <label htmlFor={inputId}>{labelText}</label>
                  {tooltip}
                </div>
                {choices ? (
                  <select
                    id={inputId}
                    className={styles.select}
                    value={value}
                    aria-describedby={describedBy}
                    aria-invalid={invalid || undefined}
                    onChange={(e) => onChange(field, e.target.value)}
                  >
                    {(choices.includes(value) ? choices : [value, ...choices]).map((choice) => (
                      <option key={choice} value={choice}>
                        {choice}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div
                    className={invalid ? `${styles.inputBox} ${styles.invalid}` : styles.inputBox}
                  >
                    {unit?.prefix && (
                      <span className={styles.affix} aria-hidden="true">
                        {unit.prefix}
                      </span>
                    )}
                    <NumberInput
                      field={field}
                      id={inputId}
                      stored={value}
                      describedBy={describedBy}
                      invalid={invalid}
                      onChange={onChange}
                    />
                    {unit?.suffix && (
                      <span className={styles.affix} aria-hidden="true">
                        {unit.suffix}
                      </span>
                    )}
                  </div>
                )}
              </>
            )}
            {invalid && (
              <p id={errorId} className={styles.error}>
                {error}
              </p>
            )}
            {(unitText || help) && (
              <span id={descriptionId} className={styles.srOnly}>
                {[unitText ? `Unit: ${unitText}.` : null, help].filter(Boolean).join(" ")}
              </span>
            )}
            {zeroNote && (
              <p id={noteId} className={styles.note}>
                {zeroNote}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
};

interface SettingsDisclosureProps {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
  card?: boolean;
  /** Marks a section that contains an invalid field. */
  invalid?: boolean;
}

/** Collapsible settings section with the same chevron as `ConfigSection`. */
export const SettingsDisclosure = ({
  title,
  defaultOpen = false,
  children,
  card = false,
  invalid = false,
}: SettingsDisclosureProps) => (
  <details
    className={card ? `${styles.disclosure} ${styles.card}` : styles.disclosure}
    open={defaultOpen}
  >
    <summary className={styles.summary}>
      <span>
        {title}
        {invalid && <span className={styles.sectionError}> · check a value</span>}
      </span>
      <span className={styles.chevron} aria-hidden="true">
        ▾
      </span>
    </summary>
    <div className={styles.content}>{children}</div>
  </details>
);

interface SettingsFieldGroupsProps extends Omit<SettingsFieldGridProps, "fields"> {
  groups: readonly SettingsMeaningGroup[];
  otherFields: readonly string[];
}

/** One collapsible section per meaning group; the first starts open. */
export const SettingsFieldGroups = ({
  groups,
  otherFields,
  ...gridProps
}: SettingsFieldGroupsProps) => {
  const sections = [
    ...groups.map((group) => ({
      id: group.id as string,
      title: group.title,
      fields: group.fields,
    })),
    ...(otherFields.length > 0
      ? [{ id: "other", title: "Other filters", fields: otherFields }]
      : []),
  ];

  return (
    <div className={styles.groups}>
      {sections.map((section, index) => (
        <SettingsDisclosure
          key={section.id}
          title={`${section.title} (${section.fields.length})`}
          defaultOpen={index === 0}
          invalid={section.fields.some((field) => Boolean(gridProps.errors?.[field]))}
        >
          <SettingsFieldGrid fields={section.fields} {...gridProps} />
        </SettingsDisclosure>
      ))}
    </div>
  );
};
