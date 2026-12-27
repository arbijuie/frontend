import { useId, useMemo, useState } from "react";
import type { ConfigPresetName, ConfigResponse } from "../../api/types";
import type { MePreferencesResponse } from "../../api/me-preferences";
import { useUpdateMePreferences } from "../../hooks/useUpdateMePreferences";
import {
  type Draft,
  buildDraftFromRunbookValues,
  buildEffectiveDisplayValues,
  buildPreferencesPatchFromDraft,
  buildRunbookBaseValues,
  editableRunbookFields,
  hasInvalidDraftValues,
  presetValuesForSelection,
} from "../../lib/runbookPreferences";
import {
  FIELD_LABELS,
  PRODUCT_MODES,
  fieldHelp,
  fieldLabel,
  meaningGroupsForStyleFields,
  modeForPreset,
  ungroupedStyleFields,
} from "../../lib/settingsModel";
import pageStyles from "../../styles/Page.module.scss";
import styles from "./StylePresetEditor.module.scss";

type ProfilePreset = ConfigPresetName | null;

interface StylePresetEditorProps {
  config: ConfigResponse;
  preferences: MePreferencesResponse;
}

interface FieldGridProps {
  fields: readonly string[];
  draft: Draft;
  idPrefix: string;
  onChange: (field: string, value: string | boolean) => void;
}

const FieldGrid = ({ fields, draft, idPrefix, onChange }: FieldGridProps) => (
  <div className={styles.grid}>
    {fields.map((field) => {
      const value = draft[field];
      if (value === undefined) {
        return null;
      }
      const isBoolean = typeof value === "boolean";
      const inputId = `${idPrefix}-${field}`;
      const help = fieldHelp(field);
      const helpId = help ? `${inputId}-help` : undefined;
      const labelText = fieldLabel(field);

      if (isBoolean) {
        const checked = value as boolean;
        return (
          <div key={`${idPrefix}-${field}`} className={styles.booleanField}>
            <div className={styles.booleanRow}>
              <input
                id={inputId}
                type="checkbox"
                checked={checked}
                aria-describedby={helpId}
                onChange={(e) => onChange(field, e.target.checked)}
              />
              <div className={styles.label}>
                <div className={styles.labelRow}>
                  <label htmlFor={inputId}>{labelText}</label>
                  <span className={styles.stateBadge}>{checked ? "On" : "Off"}</span>
                </div>
              </div>
            </div>
            {help && (
              <p id={helpId} className={styles.fieldHelp}>
                {help}
              </p>
            )}
          </div>
        );
      }

      return (
        <div key={`${idPrefix}-${field}`} className={styles.field}>
          <div className={styles.label}>
            <label htmlFor={inputId}>{labelText}</label>
          </div>
          <input
            id={inputId}
            className={styles.input}
            type="number"
            step="any"
            value={value as string}
            aria-describedby={helpId}
            onChange={(e) => onChange(field, e.target.value)}
          />
          {help && (
            <p id={helpId} className={styles.fieldHelp}>
              {help}
            </p>
          )}
        </div>
      );
    })}
  </div>
);

/**
 * Style personal home:
 * 1) Pick a trading-style preset (same Careful / Balanced / Bold / Discovery as Deals).
 * 2) Meaning-based groups for fields Style still owns (Deals layer-1 knobs hidden).
 * 3) Editable individual fields inside those groups.
 * Save still writes the full personal field set so hidden Deals overrides persist.
 * Shared defaults remains the only operator screen with the full shared number set.
 */
const StylePresetEditor = ({ config, preferences }: StylePresetEditorProps) => {
  const baseId = useId();
  const updateMePreferences = useUpdateMePreferences();

  const editableFields = useMemo(() => editableRunbookFields(preferences), [preferences]);
  const availableModes = useMemo(() => {
    const presetKeys = new Set(Object.keys(preferences.runbook_presets));
    return PRODUCT_MODES.filter((mode) => presetKeys.has(mode.preset));
  }, [preferences.runbook_presets]);

  const savedPreset = preferences.selected_preset;
  const [presetDraft, setPresetDraft] = useState<ProfilePreset | undefined>(undefined);
  const [fieldOverrides, setFieldOverrides] = useState<Partial<Draft>>({});
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [expertsOpen, setExpertsOpen] = useState(false);
  const discoveryMode = availableModes.find((mode) => mode.key === "discovery");

  const selectedPreset = presetDraft === undefined ? savedPreset : presetDraft;
  const traderModes = availableModes.filter(
    (mode) => mode.key !== "discovery" || selectedPreset === "exploratory"
  );

  const baseValues = useMemo(
    () =>
      buildEffectiveDisplayValues(
        config,
        preferences,
        editableFields,
        selectedPreset,
        presetDraft === undefined
      ),
    [config, editableFields, preferences, presetDraft, selectedPreset]
  );

  const draft: Draft = useMemo(
    () =>
      ({
        ...buildDraftFromRunbookValues(baseValues, editableFields),
        ...fieldOverrides,
      }) as Draft,
    [baseValues, editableFields, fieldOverrides]
  );

  // Deals owns layer-1 knobs (score/hold/order/slip/max diff APR); hide them here.
  const meaningGroups = useMemo(
    () => meaningGroupsForStyleFields(editableFields),
    [editableFields]
  );
  const otherFields = useMemo(
    () => ungroupedStyleFields(editableFields),
    [editableFields]
  );

  const presetChanged = presetDraft !== undefined && presetDraft !== savedPreset;
  const overridesClearedToRuntime =
    presetDraft === null &&
    savedPreset === null &&
    Object.keys(preferences.runbook_overrides).length > 0 &&
    Object.keys(fieldOverrides).length === 0;
  const hasDraft =
    Object.keys(fieldOverrides).length > 0 || presetChanged || overridesClearedToRuntime;
  const invalidFields = hasInvalidDraftValues(draft, editableFields);
  const submitting = updateMePreferences.isPending;
  const savedHasOverrides = Object.keys(preferences.runbook_overrides).length > 0;
  const activeLabel =
    selectedPreset !== null
      ? (modeForPreset(selectedPreset)?.label ?? selectedPreset)
      : "live defaults";

  const selectPreset = (presetKey: ConfigPresetName) => {
    setError(null);
    setPresetDraft(presetKey);
    if (presetKey === savedPreset) {
      setFieldOverrides(
        buildDraftFromRunbookValues(preferences.runbook_overrides, editableFields)
      );
      setHint(
        `Showing ${modeForPreset(presetKey)?.label ?? presetKey} with your saved tweaks.`
      );
      return;
    }
    setFieldOverrides({});
    setHint(
      `Showing ${modeForPreset(presetKey)?.label ?? presetKey} values — edit below, then save.`
    );
  };

  const setField = (field: string, value: string | boolean) => {
    setFieldOverrides((prev) => ({ ...prev, [field]: value }));
    setError(null);
    setHint(null);
  };

  const onResetDraft = () => {
    setPresetDraft(undefined);
    setFieldOverrides({});
    setError(null);
    setHint("Draft reset to your saved style.");
  };

  const onUseLiveDefaults = () => {
    setPresetDraft(null);
    setFieldOverrides({});
    setError(null);
    setHint("Style cleared in draft — save to follow live shared defaults.");
  };

  const onSave = async () => {
    if (!hasDraft) {
      setHint("No style changes to save.");
      return;
    }
    if (invalidFields.length > 0) {
      setError(
        `Invalid value for: ${invalidFields.map((field) => FIELD_LABELS[field] ?? field).join(", ")}`
      );
      return;
    }

    const presetBaseValues = buildRunbookBaseValues(
      config,
      editableFields,
      presetValuesForSelection(preferences, selectedPreset)
    );
    const { patch, invalidFields: payloadInvalid } = buildPreferencesPatchFromDraft(
      draft,
      editableFields,
      presetBaseValues,
      selectedPreset
    );
    if (payloadInvalid.length > 0) {
      setError(
        `Invalid value for: ${payloadInvalid.map((field) => FIELD_LABELS[field] ?? field).join(", ")}`
      );
      return;
    }

    const overrides = patch.runbook_overrides ?? {};
    try {
      await updateMePreferences.mutateAsync(patch);
      setPresetDraft(undefined);
      setFieldOverrides({});
      setError(null);
      setHint(
        selectedPreset === null
          ? Object.keys(overrides).length > 0
            ? "Style updated (live defaults + manual tweaks)."
            : "Style now follows live shared defaults."
          : Object.keys(overrides).length > 0
            ? `Style saved (${modeForPreset(selectedPreset)?.label ?? selectedPreset} + tweaks).`
            : `Style saved (${modeForPreset(selectedPreset)?.label ?? selectedPreset}).`
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save style");
    }
  };

  const onDisableProfile = async () => {
    try {
      await updateMePreferences.mutateAsync({ preset: null, runbook_overrides: {} });
      setPresetDraft(undefined);
      setFieldOverrides({});
      setError(null);
      setHint("Personal style disabled.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to disable style");
    }
  };

  const profileActive = savedPreset !== null || savedHasOverrides;
  const profileInvalid = preferences.invalid_profile === true;

  return (
    <div>
      <p className={styles.note}>
        Choose a style, then open a group to tweak fields Settings owns. Score, hold, order, slip,
        and max diff APR are edited on Deals → For experts. This sets your Deals feed only — not
        shared defaults for everyone.
      </p>

      {error && (
        <div className={pageStyles.errorBox} role="alert">
          {error}
        </div>
      )}
      {hint && (
        <div className={pageStyles.hint} role="status">
          {hint}
        </div>
      )}
      {profileInvalid && (
        <div className={pageStyles.errorBox} role="alert">
          Stored personal style is invalid. Disable style to clear it, then save again.
        </div>
      )}

      <div
        className={styles.presetRow}
        role="radiogroup"
        aria-label="Trading style preset"
      >
        {traderModes.map((mode) => {
          const selected = selectedPreset === mode.preset;
          return (
            <button
              key={mode.key}
              type="button"
              role="radio"
              aria-checked={selected}
              className={`${styles.presetButton} ${selected ? styles.presetButtonActive : ""}`}
              disabled={submitting}
              onClick={() => selectPreset(mode.preset)}
            >
              <span className={styles.presetLabel}>{mode.label}</span>
              <span className={styles.presetSummary}>{mode.summary}</span>
            </button>
          );
        })}
      </div>
      {discoveryMode && (
        <details
          className={styles.valuesCard}
          open={expertsOpen}
          onToggle={(event) => setExpertsOpen((event.target as HTMLDetailsElement).open)}
        >
          <summary>For experts: Discovery style</summary>
          <p className={styles.note}>
            Discovery uses the loosest filters. It stays off the default style picker.
          </p>
          {selectedPreset !== "exploratory" && (
          <button
            type="button"
            role="radio"
            aria-checked={selectedPreset === discoveryMode.preset}
            className={`${styles.presetButton} ${
              selectedPreset === discoveryMode.preset ? styles.presetButtonActive : ""
            }`}
            disabled={submitting}
            onClick={() => selectPreset(discoveryMode.preset)}
          >
            <span className={styles.presetLabel}>{discoveryMode.label}</span>
            <span className={styles.presetSummary}>{discoveryMode.summary}</span>
          </button>
          )}
        </details>
      )}

      <div className={styles.valuesCard}>
        <h3 className={styles.valuesTitle}>Values that will apply</h3>
        <div className={styles.statusRow}>
          <span>
            Draft base: {activeLabel}
            {presetDraft === undefined && savedHasOverrides ? " · with saved tweaks" : ""}
          </span>
        </div>

        {meaningGroups.map((group, index) => (
          <details
            key={group.title}
            className={styles.groupDetails}
            open={index === 0}
          >
            <summary className={styles.groupSummary}>
              {group.title} ({group.fields.length})
            </summary>
            <div className={styles.groupContent}>
              <FieldGrid
                fields={group.fields}
                draft={draft}
                idPrefix={`${baseId}-${group.title}`}
                onChange={setField}
              />
            </div>
          </details>
        ))}

        {otherFields.length > 0 && (
          <details className={styles.groupDetails}>
            <summary className={styles.groupSummary}>
              Other filters ({otherFields.length})
            </summary>
            <div className={styles.groupContent}>
              <FieldGrid
                fields={otherFields}
                draft={draft}
                idPrefix={`${baseId}-other`}
                onChange={setField}
              />
            </div>
          </details>
        )}

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.buttonSecondary}
            onClick={onResetDraft}
            disabled={submitting}
          >
            Reset draft
          </button>
          <button
            type="button"
            className={styles.buttonPrimary}
            onClick={() => void onSave()}
            disabled={submitting || !hasDraft}
          >
            Save style
          </button>
          <button
            type="button"
            className={styles.buttonSecondary}
            onClick={onUseLiveDefaults}
            disabled={submitting}
          >
            Use live defaults
          </button>
          <button
            type="button"
            className={styles.buttonSecondary}
            onClick={() => void onDisableProfile()}
            disabled={submitting || (!profileActive && !profileInvalid)}
          >
            Disable style
          </button>
        </div>
      </div>
    </div>
  );
};

export default StylePresetEditor;
