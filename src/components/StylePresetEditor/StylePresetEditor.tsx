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
  preservedHiddenOverrides,
  presetValuesForSelection,
} from "../../lib/runbookPreferences";
import {
  FIELD_LABELS,
  PRODUCT_MODES,
  meaningGroupsForStyleFields,
  modeForPreset,
  ungroupedStyleFields,
} from "../../lib/settingsModel";
import {
  SettingsDisclosure,
  SettingsFieldGroups,
} from "../SettingsFields/SettingsFields";
import { draftErrors } from "../../lib/settingsValidation";
import pageStyles from "../../styles/Page.module.scss";
import styles from "./StylePresetEditor.module.scss";

type ProfilePreset = ConfigPresetName | null;

interface StylePresetEditorProps {
  config: ConfigResponse;
  preferences: MePreferencesResponse;
}

/**
 * Style personal home:
 * 1) Pick a trading-style preset (same Careful / Balanced / Bold / Discovery as Deals).
 * 2) Customize: Discovery plus meaning-based groups for fields Style still owns
 *    (Deals layer-1 knobs hidden).
 * 3) Editable individual fields inside those groups.
 * Save still writes the full personal field set so hidden overrides persist.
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
  const discoveryMode = availableModes.find((mode) => mode.key === "discovery");

  const selectedPreset = presetDraft === undefined ? savedPreset : presetDraft;
  const traderModes = availableModes.filter(
    (mode) => mode.key !== "discovery" || selectedPreset === "exploratory"
  );

  // Only the explicit "Use live defaults" reset drops the hidden stored values.
  const hiddenOverrides = useMemo(
    () => (presetDraft === null ? {} : preservedHiddenOverrides(preferences)),
    [preferences, presetDraft]
  );

  const baseValues = useMemo(
    () => ({
      ...buildEffectiveDisplayValues(
        config,
        preferences,
        editableFields,
        selectedPreset,
        presetDraft === undefined
      ),
      ...hiddenOverrides,
    }),
    [config, editableFields, hiddenOverrides, preferences, presetDraft, selectedPreset]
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
  const profileInvalid = preferences.invalid_profile === true;
  const invalidProfileCleared = profileInvalid && presetDraft === null;
  const savedDisplay = buildDraftFromRunbookValues(baseValues, editableFields);
  const fieldsChanged = Object.entries(fieldOverrides).some(
    ([field, value]) => value !== savedDisplay[field]
  );
  const hasDraft =
    fieldsChanged ||
    presetChanged ||
    overridesClearedToRuntime ||
    invalidProfileCleared;
  const fieldErrors = draftErrors(draft, editableFields, { exitHidden: true });
  const invalidFields = Object.keys(fieldErrors);
  const submitting = updateMePreferences.isPending;
  const savedHasOverrides = Object.keys(preferences.runbook_overrides).length > 0;
  const selectedMode = selectedPreset !== null ? modeForPreset(selectedPreset) : null;
  const selectionSummary =
    selectedPreset === null
      ? "Following shared defaults."
      : `${selectedMode?.label ?? selectedPreset}${selectedMode ? `: ${selectedMode.summary}` : ""}`;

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
      `Showing ${modeForPreset(presetKey)?.label ?? presetKey} values — save to apply.`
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

    const overrides = { ...patch.runbook_overrides, ...hiddenOverrides };
    try {
      await updateMePreferences.mutateAsync({ ...patch, runbook_overrides: overrides });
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

  return (
    <div>
      <p className={styles.note}>
        Pick a style for your own Deals feed. Shared defaults for everyone stay the same.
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
          Stored personal style is invalid. Choose Use live defaults and save to clear it.
        </div>
      )}

      <div className={styles.presetRow} role="radiogroup" aria-label="Trading style preset">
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
              {mode.label}
            </button>
          );
        })}
      </div>
      <p className={styles.presetSummary}>
        {selectionSummary}
        {presetDraft === undefined && savedHasOverrides ? " Your saved tweaks apply." : ""}
      </p>

      <SettingsDisclosure title="Customize" card invalid={invalidFields.length > 0}>
        {discoveryMode && selectedPreset !== discoveryMode.preset && (
          <div className={styles.discovery}>
            <button
              type="button"
              aria-label={`Use ${discoveryMode.label} style`}
              className={styles.presetButton}
              disabled={submitting}
              onClick={() => selectPreset(discoveryMode.preset)}
            >
              {discoveryMode.label}
            </button>
            <span className={styles.discoverySummary}>{discoveryMode.summary}</span>
          </div>
        )}
        <p className={styles.note}>
          Score, hold, order, slip, and max diff APR are edited on Deals → For experts.
        </p>
        <SettingsFieldGroups
          groups={meaningGroups}
          otherFields={otherFields}
          draft={draft}
          errors={fieldErrors}
          idPrefix={baseId}
          onChange={setField}
        />
      </SettingsDisclosure>

      <div className={styles.actions}>
        {hasDraft && (
          <>
            <button
              type="button"
              className={styles.buttonPrimary}
              onClick={() => void onSave()}
              disabled={submitting}
            >
              Save style
            </button>
            <button
              type="button"
              className={styles.buttonSecondary}
              onClick={onResetDraft}
              disabled={submitting}
            >
              Reset draft
            </button>
          </>
        )}
        <button
          type="button"
          className={styles.buttonSecondary}
          onClick={onUseLiveDefaults}
          disabled={submitting}
        >
          Use live defaults
        </button>
      </div>
    </div>
  );
};

export default StylePresetEditor;
