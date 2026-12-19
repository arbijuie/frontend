import { useId, useState, type FormEvent, type KeyboardEvent } from "react";
import type { ConfigResponse, ConfigPresetName } from "../../api/types";
import type {
  MePreferencesResponse,
  RunbookPreferenceValue,
} from "../../api/me-preferences";
import { useUpdateMePreferences } from "../../hooks/useUpdateMePreferences";
import { PRODUCT_MODES, modeForPreset } from "../../lib/productModes";
import {
  buildDraftFromRunbookValues,
  buildProfileOverridePayload,
  buildRunbookBaseValues,
  isRunbookPreferenceValue,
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
   */
  mePreferences?: MePreferencesResponse | null;
  /** Enable in-place edits that refresh the Deals board via preferences. */
  editable?: boolean;
}

function formatKnobDisplay(field: RuntimeKnobField, value: number): string {
  if (field === "default_order_size_usd") {
    return value.toLocaleString();
  }
  return String(value);
}

const RuntimeKnobsCard = ({
  config,
  mePreferences = null,
  editable = false,
}: RuntimeKnobsCardProps) => {
  const baseId = useId();
  const updateMePreferences = useUpdateMePreferences();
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
    if (trimmed === formatKnobDisplay(field, current) || trimmed === String(current)) {
      setDraftByField((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
      return;
    }

    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) {
      setError(`Invalid value for ${FIELD_LABELS[field] ?? field}`);
      return;
    }

    // Full personal field set so PATCH (replace) keeps overrides outside these knobs.
    const profileFields = mePreferences.runbook_config_fields.filter((name) =>
      isRunbookPreferenceValue(mePreferences.effective_runbook_values[name])
    );

    const presetValues = selectedPreset
      ? mePreferences.runbook_presets[selectedPreset] ?? null
      : null;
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
    const { overrides, invalidFields } = buildProfileOverridePayload(
      draft,
      profileFields,
      baseValues
    );

    if (invalidFields.length > 0) {
      setError(`Invalid value for ${FIELD_LABELS[field] ?? field}`);
      return;
    }

    setError(null);
    setHint(null);
    setSavingField(field);
    try {
      await updateMePreferences.mutateAsync({
        preset: selectedPreset,
        runbook_overrides: overrides,
      });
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
    void commitField(field, value);
  };

  const onKnobKeyDown = (event: KeyboardEvent<HTMLInputElement>, field: RuntimeKnobField) => {
    if (event.key === "Enter") {
      event.preventDefault();
      event.currentTarget.blur();
      void commitField(field, event.currentTarget.value);
    }
    if (event.key === "Escape") {
      event.preventDefault();
      setDraftByField((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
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
          const display = draft ?? formatKnobDisplay(knob.field, value);
          const inputId = `${baseId}-${knob.field}`;
          const label = FIELD_LABELS[knob.field] ?? knob.shortLabel;

          if (!canEdit) {
            return (
              <span key={knob.field} className={styles.pill}>
                {knob.shortLabel}: {knob.prefix ?? ""}
                {formatKnobDisplay(knob.field, value)}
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
