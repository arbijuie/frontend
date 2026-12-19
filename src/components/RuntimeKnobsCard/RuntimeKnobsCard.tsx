import { useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { ConfigResponse, ConfigPresetName } from "../../api/types";
import type {
  MePreferencesResponse,
  RunbookPreferenceValue,
} from "../../api/me-preferences";
import { useUpdateMePreferences } from "../../hooks/useUpdateMePreferences";
import { PRODUCT_MODES, modeForPreset } from "../../lib/productModes";
import {
  buildDraftFromRunbookValues,
  buildPreferencesPatchFromDraft,
  buildRunbookBaseValues,
  editableRunbookFields,
  isRunbookPreferenceValue,
  parseDraftPreferenceValue,
  presetValuesForSelection,
  resolveRuntimeKnobValues,
  RUNTIME_KNOB_FIELDS,
  type RuntimeKnobField,
} from "../../lib/runbookPreferences";
import { FIELD_LABELS } from "../../lib/settingsLabels";
import styles from "./RuntimeKnobsCard.module.scss";

interface RuntimeKnobsCardProps {
  config: ConfigResponse;
  /**
   * When set with `editable`, knobs write PATCH /me/preferences (preset +
   * runbook_overrides) — same numeric model as Settings. Omit for read-only
   * (e.g. Health → For experts).
   *
   * ARB-30 editable knobs: personal prefs only via `src/lib/runbookPreferences.ts`.
   * Do not PATCH /config (Shared defaults).
   */
  mePreferences?: MePreferencesResponse | null;
  /** Enable in-place edits that refresh the Deals board via preferences. */
  editable?: boolean;
}

/** Grouped display for read-only pills. Editable inputs must stay ungrouped. */
function formatKnobPill(field: RuntimeKnobField, value: number): string {
  if (field === "default_order_size_usd") {
    return value.toLocaleString();
  }
  return String(value);
}

/** `type="number"` cannot show locale grouping; keep the raw numeric string. */
function formatKnobInput(value: number): string {
  return String(value);
}

const RuntimeKnobsCard = ({
  config,
  mePreferences = null,
  editable = false,
}: RuntimeKnobsCardProps) => {
  const baseId = useId();
  const updateMePreferences = useUpdateMePreferences();
  const skipBlurCommitRef = useRef(false);
  const [draftByField, setDraftByField] = useState<Partial<Record<RuntimeKnobField, string>>>(
    {}
  );
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [savingField, setSavingField] = useState<RuntimeKnobField | "preset" | null>(null);

  const canEdit = editable && Boolean(mePreferences);
  const knobValues = resolveRuntimeKnobValues(
    config,
    mePreferences?.effective_runbook_values ?? null
  );
  const selectedPreset = mePreferences?.selected_preset ?? null;
  const presetKeys = (Object.keys(mePreferences?.runbook_presets ?? {}) as ConfigPresetName[]).filter(
    (key) => key in (mePreferences?.runbook_presets ?? {})
  );
  const modes = PRODUCT_MODES.filter((mode) => presetKeys.includes(mode.preset));

  const commitField = async (field: RuntimeKnobField, rawDraft: string) => {
    if (!mePreferences || updateMePreferences.isPending) {
      return;
    }

    const current = knobValues[field];
    const trimmed = rawDraft.trim();
    const label = FIELD_LABELS[field] ?? field;
    if (trimmed === formatKnobInput(current)) {
      setDraftByField((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
      return;
    }

    const parsed = parseDraftPreferenceValue(trimmed);
    if (parsed === null || typeof parsed !== "number") {
      setError(`Invalid value for ${label}`);
      return;
    }

    // Full personal field set so PATCH (replace) keeps overrides outside these knobs.
    const profileFields = editableRunbookFields(mePreferences);
    const presetValues = presetValuesForSelection(mePreferences, selectedPreset);
    const baseValues = buildRunbookBaseValues(config, profileFields, presetValues);

    const currentEffective: Record<string, RunbookPreferenceValue> = {};
    for (const name of profileFields) {
      const effective = mePreferences.effective_runbook_values[name];
      if (isRunbookPreferenceValue(effective)) {
        currentEffective[name] = effective;
      }
    }
    currentEffective[field] = parsed;

    const draft = buildDraftFromRunbookValues(currentEffective, profileFields);
    const { patch, invalidFields } = buildPreferencesPatchFromDraft(
      draft,
      profileFields,
      baseValues,
      selectedPreset
    );

    if (invalidFields.length > 0) {
      setError(`Invalid value for ${label}`);
      return;
    }

    setError(null);
    setHint(null);
    setSavingField(field);
    try {
      await updateMePreferences.mutateAsync(patch);
      setDraftByField((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
      setHint("Saved — Deals board updating");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update preferences");
    } finally {
      setSavingField(null);
    }
  };

  const applyPreset = async (preset: ConfigPresetName) => {
    if (!mePreferences || updateMePreferences.isPending) {
      return;
    }
    if (preset === selectedPreset && Object.keys(mePreferences.runbook_overrides).length === 0) {
      return;
    }
    setError(null);
    setHint(null);
    setSavingField("preset");
    try {
      await updateMePreferences.mutateAsync({
        preset,
        runbook_overrides: {},
      });
      setDraftByField({});
      const label = modeForPreset(preset)?.label ?? preset;
      setHint(`Style "${label}" applied — Deals board updating`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to apply preset");
    } finally {
      setSavingField(null);
    }
  };

  const onKnobBlur = (field: RuntimeKnobField, value: string) => {
    if (skipBlurCommitRef.current) {
      skipBlurCommitRef.current = false;
      return;
    }
    void commitField(field, value);
  };

  const suppressBlurCommit = () => {
    skipBlurCommitRef.current = true;
    // If blur does not fire, do not leave the next real blur ignored.
    window.setTimeout(() => {
      skipBlurCommitRef.current = false;
    }, 0);
  };

  const onKnobKeyDown = (event: KeyboardEvent<HTMLInputElement>, field: RuntimeKnobField) => {
    if (event.key === "Enter") {
      event.preventDefault();
      // Commit here so Enter still saves when blur does not fire. Skip the
      // following blur so the same draft is not PATCHed twice.
      suppressBlurCommit();
      void commitField(field, event.currentTarget.value);
      event.currentTarget.blur();
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      suppressBlurCommit();
      setDraftByField((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
      setError(null);
      event.currentTarget.blur();
    }
  };

  return (
    <div className={styles.card}>
      <div className={styles.title}>Runtime Knobs</div>
      {canEdit && (
        <p className={styles.intro}>
          Same numbers as Settings (personal profile). Changes save to your preferences and
          refresh this Deals board — they do not change everyone&apos;s Shared defaults.
        </p>
      )}

      {canEdit && modes.length > 0 && (
        <div className={styles.presetRow} role="group" aria-label="Style preset">
          {modes.map((mode) => {
            const active = selectedPreset === mode.preset;
            return (
              <button
                key={mode.preset}
                type="button"
                className={active ? styles.presetActive : styles.presetButton}
                aria-pressed={active}
                disabled={updateMePreferences.isPending}
                onClick={() => void applyPreset(mode.preset)}
              >
                {mode.label}
              </button>
            );
          })}
        </div>
      )}

      <div className={styles.row}>
        {RUNTIME_KNOB_FIELDS.map((knob) => {
          const value = knobValues[knob.field];
          const draft = draftByField[knob.field];
          const display = draft ?? formatKnobInput(value);
          const inputId = `${baseId}-${knob.field}`;
          const label = FIELD_LABELS[knob.field] ?? knob.shortLabel;

          if (!canEdit) {
            return (
              <span key={knob.field} className={styles.pill}>
                {knob.shortLabel}: {knob.prefix ?? ""}
                {formatKnobPill(knob.field, value)}
                {knob.suffix ? ` ${knob.suffix}` : ""}
              </span>
            );
          }

          return (
            <label key={knob.field} className={styles.knob} htmlFor={inputId} title={label}>
              <span className={styles.knobLabel}>{knob.shortLabel}</span>
              {knob.prefix ? <span className={styles.affix}>{knob.prefix}</span> : null}
              <input
                id={inputId}
                className={styles.knobInput}
                type="number"
                inputMode="decimal"
                step="any"
                value={display}
                aria-label={label}
                disabled={updateMePreferences.isPending}
                onChange={(event: FormEvent<HTMLInputElement>) => {
                  const next = event.currentTarget.value;
                  setDraftByField((prev) => ({ ...prev, [knob.field]: next }));
                  setError(null);
                }}
                onBlur={(event) => onKnobBlur(knob.field, event.currentTarget.value)}
                onKeyDown={(event) => onKnobKeyDown(event, knob.field)}
              />
              {knob.suffix ? <span className={styles.affix}>{knob.suffix}</span> : null}
              {savingField === knob.field ? (
                <span className={styles.saving} aria-hidden>
                  …
                </span>
              ) : null}
            </label>
          );
        })}
        <span className={styles.pill} title="Not a personal runbook field — runtime only">
          depth: {config.min_depth_quality}
        </span>
      </div>

      {canEdit && error && (
        <div className={styles.error} role="alert">
          {error}
        </div>
      )}
      {canEdit && hint && !error && (
        <div className={styles.hint} role="status">
          {hint}
        </div>
      )}
    </div>
  );
};

export default RuntimeKnobsCard;
