import { useEffect, useId, useMemo, useRef, useState } from "react";
import layoutStyles from "../../styles/Page.module.scss";
import pageStyles from "./SettingsScreenerPanel.module.scss";
import { useConfig } from "../../hooks/useConfig";
import { useUpdateConfig } from "../../hooks/useUpdateConfig";
import { useUpdateMePreferences } from "../../hooks/useUpdateMePreferences";
import { useMePreferences } from "../../hooks/useMePreferences";
import ConfigAccordion, {
  type ConfigAccordionMode,
} from "../../components/ConfigAccordion/ConfigAccordion";
import ConfigDiffPreview from "../../components/ConfigDiffPreview/ConfigDiffPreview";
import {
  type Draft,
  editableFieldsFromConfig,
  buildDraftFromConfig,
  buildDraftFromPreset,
  buildDiffRows,
  buildPatchPayload,
  detectConflicts,
  hasInvalidDraftValues,
} from "../../lib/configDraft";
import type { ConfigResponse } from "../../api/types";
import type { MePreferencesUpdateRequest, RunbookPreferenceValue } from "../../api/me-preferences";
import { POLL_INTERVAL_MS } from "../../api/config";
import {
  FIELD_LABELS,
  SPLIT_PERSONAL_FIELDS,
  fieldHelp,
  fieldLabel,
  splitBasicAndExpertFields,
} from "../../lib/settingsLabels";

type ProfilePreset = Exclude<MePreferencesUpdateRequest["preset"], undefined>;

export interface SettingsScreenerPanelProps {
  /**
   * Personal fields shown in the editor. When omitted on the temporary Screener home,
   * fields already moved to their own More items (`SPLIT_PERSONAL_FIELDS`) are hidden.
   * Draft/save always use the full personal field set so overrides outside this page stay intact.
   */
  personalVisibleFields?: readonly string[];
  /** Flat-list label for a single More group page. */
  personalGroupLabel?: string;
  /** Section title for the personal editor (default Screener). */
  personalSectionTitle?: string;
  /** Intro under the personal section title. */
  personalIntro?: string;
  /** Hide the For experts / shared-defaults block. */
  hideExperts?: boolean;
  /** Live-snapshot mode (default full). */
  snapshotMode?: ConfigAccordionMode;
  /**
   * Hide the personal profile editor. When true, shared defaults + live snapshot
   * render flat (no "For experts" disclosure) — used by Shared defaults page.
   */
  hidePersonal?: boolean;
}

interface FieldListProps {
  fields: readonly string[];
  draft: Draft;
  idPrefix: string;
  showTechnicalName: boolean;
  onChange: (field: string, value: string | boolean) => void;
}

const ConfigFieldGrid = ({
  fields,
  draft,
  idPrefix,
  showTechnicalName,
  onChange,
}: FieldListProps) => (
  <div className={pageStyles.grid}>
    {fields.map((field) => {
      const value = draft[field];
      const isBoolean = typeof value === "boolean";
      const inputId = `${idPrefix}-${field}`;
      const help = fieldHelp(field);
      const helpId = help ? `${inputId}-help` : undefined;
      const labelText = fieldLabel(field);

      if (isBoolean) {
        const checked = value as boolean;
        return (
          <div key={`${idPrefix}-${field}`} className={pageStyles.booleanField}>
            <div className={pageStyles.booleanRow}>
              <input
                id={inputId}
                type="checkbox"
                checked={checked}
                aria-describedby={helpId}
                onChange={(e) => onChange(field, e.target.checked)}
              />
              <div className={pageStyles.label}>
                <div className={pageStyles.labelRow}>
                  <label htmlFor={inputId}>{labelText}</label>
                  <span className={pageStyles.stateBadge}>{checked ? "On" : "Off"}</span>
                </div>
                {showTechnicalName && <code className={pageStyles.techName}>{field}</code>}
              </div>
            </div>
            {help && (
              <p id={helpId} className={pageStyles.fieldHelp}>
                {help}
              </p>
            )}
          </div>
        );
      }

      return (
        <div key={`${idPrefix}-${field}`} className={pageStyles.field}>
          <div className={pageStyles.label}>
            <label htmlFor={inputId}>{labelText}</label>
            {showTechnicalName && <code className={pageStyles.techName}>{field}</code>}
          </div>
          <input
            id={inputId}
            className={pageStyles.input}
            type="number"
            step="any"
            value={value as string}
            aria-describedby={helpId}
            onChange={(e) => onChange(field, e.target.value)}
          />
          {help && (
            <p id={helpId} className={pageStyles.fieldHelp}>
              {help}
            </p>
          )}
        </div>
      );
    })}
  </div>
);

interface SplitFieldEditorProps {
  editableFields: readonly string[];
  draft: Draft;
  idPrefix: string;
  onChange: (field: string, value: string | boolean) => void;
  /**
   * When set, show only these fields as a flat list (Settings → More group page).
   * Draft/save still use the full `editableFields` set so other overrides are preserved.
   */
  visibleFields?: readonly string[];
  /** Optional flat-list group label when `visibleFields` is set. */
  visibleGroupLabel?: string;
}

const SplitFieldEditor = ({
  editableFields,
  draft,
  idPrefix,
  onChange,
  visibleFields,
  visibleGroupLabel,
}: SplitFieldEditorProps) => {
  const flatVisible = useMemo(() => {
    if (!visibleFields) return null;
    const editableSet = new Set(editableFields);
    return visibleFields.filter((field) => editableSet.has(field));
  }, [editableFields, visibleFields]);

  const { basicFields, expertGroups } = useMemo(
    () => splitBasicAndExpertFields(editableFields),
    [editableFields]
  );
  const expertCount = expertGroups.reduce((sum, group) => sum + group.fields.length, 0);

  if (flatVisible) {
    return (
      <div className={pageStyles.fieldGroup}>
        {visibleGroupLabel && <div className={pageStyles.groupLabel}>{visibleGroupLabel}</div>}
        <ConfigFieldGrid
          fields={flatVisible}
          draft={draft}
          idPrefix={idPrefix}
          showTechnicalName={false}
          onChange={onChange}
        />
      </div>
    );
  }

  return (
    <>
      {basicFields.length > 0 && (
        <div className={pageStyles.fieldGroup}>
          <div className={pageStyles.groupLabel}>Deal filters & sizing</div>
          <ConfigFieldGrid
            fields={basicFields}
            draft={draft}
            idPrefix={idPrefix}
            showTechnicalName={false}
            onChange={onChange}
          />
        </div>
      )}

      {expertGroups.length > 0 && (
        <details className={pageStyles.expertDetails}>
          <summary className={pageStyles.expertSummary}>
            More filters ({expertCount})
          </summary>
          <div className={pageStyles.expertContent}>
            {expertGroups.map((group) => (
              <div key={`${idPrefix}-${group.title}`} className={pageStyles.fieldGroup}>
                <div className={pageStyles.groupLabel}>{group.title}</div>
                <ConfigFieldGrid
                  fields={group.fields}
                  draft={draft}
                  idPrefix={idPrefix}
                  showTechnicalName={true}
                  onChange={onChange}
                />
              </div>
            ))}
          </div>
        </details>
      )}
    </>
  );
};

function isRunbookPreferenceValue(value: unknown): value is RunbookPreferenceValue {
  return typeof value === "number" || typeof value === "boolean";
}

function buildDraftFromRunbookValues(
  values: Record<string, RunbookPreferenceValue>,
  editableFields: string[]
): Draft {
  const draft: Draft = {};
  for (const field of editableFields) {
    const value = values[field];
    if (typeof value === "boolean") {
      draft[field] = value;
      continue;
    }
    if (typeof value === "number") {
      draft[field] = String(value);
    }
  }
  return draft;
}

function parseDraftPreferenceValue(value: string | boolean): RunbookPreferenceValue | null {
  if (typeof value === "boolean") {
    return value;
  }
  const normalized = value.trim();
  if (normalized.length === 0) {
    return null;
  }
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function buildRunbookBaseValues(
  config: ConfigResponse,
  editableFields: string[],
  presetValues: Record<string, RunbookPreferenceValue> | null
): Record<string, RunbookPreferenceValue> {
  const baseValues: Record<string, RunbookPreferenceValue> = {};

  for (const field of editableFields) {
    const presetValue = presetValues ? presetValues[field] : undefined;
    if (isRunbookPreferenceValue(presetValue)) {
      baseValues[field] = presetValue;
      continue;
    }
    const raw = config[field as keyof ConfigResponse];
    if (isRunbookPreferenceValue(raw)) {
      baseValues[field] = raw;
    }
  }

  return baseValues;
}

function buildProfileOverridePayload(
  draft: Draft,
  editableFields: string[],
  baseValues: Record<string, RunbookPreferenceValue>
): { overrides: Record<string, RunbookPreferenceValue>; invalidFields: string[] } {
  const overrides: Record<string, RunbookPreferenceValue> = {};
  const invalidFields: string[] = [];

  for (const field of editableFields) {
    const raw = draft[field];
    if (raw === undefined) {
      continue;
    }
    const parsed = parseDraftPreferenceValue(raw);
    if (parsed === null) {
      invalidFields.push(field);
      continue;
    }
    const current = baseValues[field];
    if (current === undefined || typeof current !== typeof parsed || current !== parsed) {
      overrides[field] = parsed;
    }
  }

  return { overrides, invalidFields };
}

/**
 * Personal runbook editors (groups 2–5) and shared-defaults / operator snapshot (group 7).
 */
export const SettingsScreenerPanel = ({
  personalVisibleFields,
  personalGroupLabel,
  personalSectionTitle = "Screener",
  personalIntro = "Filters for your Deals feed only. Style under Display & alerts sets the preset base; change fields here for personal overrides.",
  hideExperts = false,
  snapshotMode = "full",
  hidePersonal = false,
}: SettingsScreenerPanelProps = {}) => {
  const baseId = useId();

  const [draftOverrides, setDraftOverrides] = useState<Partial<Draft>>({});
  const [baselineConfig, setBaselineConfig] = useState<ConfigResponse | null>(null);
  const [persist, setPersist] = useState(true);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const previewButtonRef = useRef<HTMLButtonElement>(null);
  const restoreFocusRef = useRef(false);

  const hasDraft = Object.keys(draftOverrides).length > 0;

  const { data, error, loading, fetching, refetch } = useConfig({
    staleTime: hasDraft ? 0 : Infinity,
    refetchInterval: hasDraft ? POLL_INTERVAL_MS : undefined,
  });
  const updateConfig = useUpdateConfig();

  const {
    data: mePreferences,
    error: mePreferencesError,
    loading: mePreferencesLoading,
    fetching: mePreferencesFetching,
  } = useMePreferences();
  const updateMePreferences = useUpdateMePreferences();

  const [profilePresetDraft, setProfilePresetDraft] = useState<ProfilePreset | undefined>(undefined);
  const [profileDraftOverrides, setProfileDraftOverrides] = useState<Partial<Draft>>({});
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileHint, setProfileHint] = useState<string | null>(null);

  // Unsaved profile drafts are cleared by remounting this panel (TraderSettingsPage
  // bumps screenerResetKey after a successful Style apply) — avoid setState-in-effect.

  useEffect(() => {
    if (!previewOpen && restoreFocusRef.current && !updateConfig.isPending) {
      restoreFocusRef.current = false;
      previewButtonRef.current?.focus();
    }
  }, [previewOpen, updateConfig.isPending]);

  const editableFields = useMemo(() => (data ? editableFieldsFromConfig(data) : []), [data]);

  const profileEditableFields = useMemo(
    () =>
      mePreferences
        ? mePreferences.runbook_config_fields.filter((field) =>
            isRunbookPreferenceValue(mePreferences.effective_runbook_values[field])
          )
        : [],
    [mePreferences]
  );

  const resolvedPersonalVisibleFields = useMemo(() => {
    if (personalVisibleFields) {
      return personalVisibleFields;
    }
    const moved = new Set(SPLIT_PERSONAL_FIELDS);
    return profileEditableFields.filter((field) => !moved.has(field));
  }, [personalVisibleFields, profileEditableFields]);
  const savedProfilePreset = mePreferences?.selected_preset ?? null;
  const selectedProfilePreset =
    profilePresetDraft === undefined ? savedProfilePreset : profilePresetDraft;

  const profileBaseValues = useMemo(() => {
    if (!mePreferences) {
      return {} as Record<string, RunbookPreferenceValue>;
    }
    if (!data) {
      return Object.fromEntries(
        profileEditableFields
          .map((field) => [field, mePreferences.effective_runbook_values[field]])
          .filter(([, value]) => isRunbookPreferenceValue(value))
      ) as Record<string, RunbookPreferenceValue>;
    }
    const resolvedPreset =
      profilePresetDraft === undefined ? savedProfilePreset : selectedProfilePreset;
    const presetValues = resolvedPreset ? mePreferences.runbook_presets[resolvedPreset] ?? null : null;
    const baseValues = buildRunbookBaseValues(data, profileEditableFields, presetValues);

    if (profilePresetDraft === undefined) {
      for (const field of profileEditableFields) {
        const overrideValue = mePreferences.runbook_overrides[field];
        if (isRunbookPreferenceValue(overrideValue)) {
          baseValues[field] = overrideValue;
        }
      }
    }

    return baseValues;
  }, [
    data,
    mePreferences,
    profileEditableFields,
    profilePresetDraft,
    savedProfilePreset,
    selectedProfilePreset,
  ]);

  const draft: Draft | null = data
    ? (Object.fromEntries(
        Object.entries({
          ...buildDraftFromConfig(data, editableFields),
          ...draftOverrides,
        }).filter(([, value]) => value !== undefined)
      ) as Draft)
    : null;

  const profileDraft: Draft | null = mePreferences
    ? (Object.fromEntries(
        Object.entries({
          ...buildDraftFromRunbookValues(profileBaseValues, profileEditableFields),
          ...profileDraftOverrides,
        }).filter(([, value]) => value !== undefined)
      ) as Draft)
    : null;

  const diffRows = data && draft ? buildDiffRows(draft, data, editableFields) : [];
  const invalidFields = draft ? hasInvalidDraftValues(draft, editableFields) : [];
  const profileInvalidFields = profileDraft
    ? hasInvalidDraftValues(profileDraft, profileEditableFields)
    : [];
  const conflicts =
    data && baselineConfig ? detectConflicts(baselineConfig, data, editableFields) : [];
  const profilePresetChanged =
    profilePresetDraft !== undefined && profilePresetDraft !== savedProfilePreset;
  const profileOverridesClearedToRuntimeBase =
    profilePresetDraft === null &&
    savedProfilePreset === null &&
    Object.keys(mePreferences?.runbook_overrides ?? {}).length > 0 &&
    Object.keys(profileDraftOverrides).length === 0;
  const profileHasDraft =
    Object.keys(profileDraftOverrides).length > 0 ||
    profilePresetChanged ||
    profileOverridesClearedToRuntimeBase;

  const presetKeys = data ? Object.keys(data.runbook_presets) : [];
  const profilePresetKeys = mePreferences
    ? (Object.keys(mePreferences.runbook_presets) as Array<Exclude<ProfilePreset, null>>)
    : [];

  const startEditingIfNeeded = () => {
    if (!baselineConfig && data) {
      setBaselineConfig(data);
    }
  };

  const setFieldOverride = (field: string, value: string | boolean) => {
    startEditingIfNeeded();
    setDraftOverrides((prev) => ({ ...prev, [field]: value }));
    setPreviewOpen(false);
  };

  const closePreview = () => {
    restoreFocusRef.current = true;
    setPreviewOpen(false);
  };

  const onResetDraft = () => {
    setDraftOverrides({});
    setBaselineConfig(null);
    setPreviewOpen(false);
    setLocalError(null);
    setHint("Draft reset to live config");
  };

  const onRevertToPreset = (presetKey: string) => {
    if (!data) return;
    startEditingIfNeeded();
    const presetValues = data.runbook_presets[presetKey];
    const newDraft = buildDraftFromPreset(presetValues, editableFields, data);
    setDraftOverrides(newDraft);
    setPreviewOpen(false);
    setLocalError(null);
    setHint(`Draft loaded from "${presetKey}" preset — review and save to apply`);
  };

  const onOpenPreview = () => {
    if (invalidFields.length > 0) {
      setLocalError(
        `Invalid value for: ${invalidFields.map((f) => FIELD_LABELS[f] ?? f).join(", ")}`
      );
      return;
    }
    if (diffRows.length === 0) {
      setHint("No changes to save");
      return;
    }
    setLocalError(null);
    setHint(null);
    setPreviewOpen(true);
  };

  const onConfirmSave = async () => {
    if (!data || !draft) return;
    setLocalError(null);
    try {
      const payload = buildPatchPayload(draft, data, editableFields, persist);
      await updateConfig.mutateAsync(payload);
      setDraftOverrides({});
      setBaselineConfig(null);
      closePreview();
      setHint("Config updated");
    } catch (e) {
      setLocalError(e instanceof Error ? e.message : "Failed to update config");
    }
  };

  const profileActive = mePreferences
    ? mePreferences.selected_preset !== null || Object.keys(mePreferences.runbook_overrides).length > 0
    : false;
  const profileInvalid = mePreferences?.invalid_profile === true;
  const profileStatusLabel = profileInvalid ? "invalid" : profileActive ? "active" : "inactive";
  const profileSubmitting = updateMePreferences.isPending;

  const setProfileFieldOverride = (field: string, value: string | boolean) => {
    setProfileDraftOverrides((prev) => ({ ...prev, [field]: value }));
    setProfileError(null);
    setProfileHint(null);
  };

  const onResetProfileDraft = () => {
    setProfilePresetDraft(undefined);
    setProfileDraftOverrides({});
    setProfileError(null);
    setProfileHint("Profile draft reset to your current personal settings");
  };

  const onLoadProfilePreset = (presetKey: Exclude<ProfilePreset, null>) => {
    if (!mePreferences) return;
    setProfilePresetDraft(presetKey);
    setProfileError(null);
    if (presetKey === savedProfilePreset) {
      setProfileDraftOverrides(
        buildDraftFromRunbookValues(mePreferences.runbook_overrides, profileEditableFields)
      );
      setProfileHint(`Preset "${presetKey}" loaded with your saved overrides`);
      return;
    }
    setProfileDraftOverrides({});
    setProfileHint(`Preset base set to "${presetKey}" — review and save`);
  };

  const onUseRuntimeBase = () => {
    setProfilePresetDraft(null);
    setProfileDraftOverrides({});
    setProfileError(null);
    setProfileHint("Preset base cleared — using live runtime defaults");
  };

  const onSaveProfile = async () => {
    if (!data || !profileDraft) return;
    if (!profileHasDraft) {
      setProfileHint("No personal changes to save");
      return;
    }
    if (profileInvalidFields.length > 0) {
      setProfileError(
        `Invalid value for: ${profileInvalidFields
          .map((field) => FIELD_LABELS[field] ?? field)
          .join(", ")}`
      );
      return;
    }

    const presetBaseValues = buildRunbookBaseValues(
      data,
      profileEditableFields,
      selectedProfilePreset ? data.runbook_presets[selectedProfilePreset] ?? null : null
    );
    const { overrides, invalidFields: payloadInvalidFields } = buildProfileOverridePayload(
      profileDraft,
      profileEditableFields,
      presetBaseValues
    );

    if (payloadInvalidFields.length > 0) {
      setProfileError(
        `Invalid value for: ${payloadInvalidFields
          .map((field) => FIELD_LABELS[field] ?? field)
          .join(", ")}`
      );
      return;
    }

    try {
      await updateMePreferences.mutateAsync({
        preset: selectedProfilePreset,
        runbook_overrides: overrides,
      });
      setProfilePresetDraft(undefined);
      setProfileDraftOverrides({});
      setProfileError(null);
      setProfileHint(
        selectedProfilePreset === null
          ? Object.keys(overrides).length > 0
            ? "Personal profile updated (runtime base + manual overrides)"
            : "Personal profile now matches live runtime settings"
          : Object.keys(overrides).length > 0
            ? `Personal profile updated (preset "${selectedProfilePreset}" + overrides)`
            : `Personal profile updated (preset "${selectedProfilePreset}")`
      );
    } catch (e) {
      setProfileError(e instanceof Error ? e.message : "Failed to update personal profile");
    }
  };

  const onDisableProfile = async () => {
    try {
      await updateMePreferences.mutateAsync({ preset: null, runbook_overrides: {} });
      setProfilePresetDraft(undefined);
      setProfileDraftOverrides({});
      setProfileError(null);
      setProfileHint("Personal profile disabled");
    } catch (e) {
      setProfileError(e instanceof Error ? e.message : "Failed to disable personal profile");
    }
  };

  return (
    <div className={pageStyles.panel}>
      {error && (
        <div className={layoutStyles.errorBox} role="alert">
          Error: {error}
        </div>
      )}
      {localError && (
        <div className={layoutStyles.errorBox} role="alert">
          Error: {localError}
        </div>
      )}
      {mePreferencesError && (
        <div className={layoutStyles.errorBox} role="alert">
          Error: {mePreferencesError}
        </div>
      )}
      {profileError && (
        <div className={layoutStyles.errorBox} role="alert">
          Error: {profileError}
        </div>
      )}
      {loading && !data && <div role="status">Loading screener settings…</div>}
      {mePreferencesLoading && !mePreferences && (
        <div role="status">Loading personal profile…</div>
      )}
      {hint && (
        <div className={layoutStyles.hint} role="status">
          {hint}
        </div>
      )}
      {profileHint && (
        <div className={layoutStyles.hint} role="status">
          {profileHint}
        </div>
      )}

      {conflicts.length > 0 && (
        <div className={pageStyles.conflictBanner} role="alert">
          <strong>Live screener settings changed while you were editing:</strong>{" "}
          {conflicts.map((f) => FIELD_LABELS[f] ?? f).join(", ")}.{" "}
          <button type="button" className={pageStyles.conflictButton} onClick={onResetDraft}>
            Reload draft from live settings
          </button>
        </div>
      )}

      {data && (
        <>
          {!hidePersonal && (
            <section id="screener" aria-labelledby="settings-screener">
              <h2 id="settings-screener" className={layoutStyles.sectionTitle}>
                {personalSectionTitle}
              </h2>
              <p className={pageStyles.editorIntro}>{personalIntro}</p>
              <div className={pageStyles.revertRow}>
                <span className={pageStyles.revertLabel}>
                  {profileStatusLabel}
                  {selectedProfilePreset
                    ? ` · base ${selectedProfilePreset}`
                    : " · base live defaults"}
                </span>
                {mePreferencesFetching && (
                  <span className={pageStyles.revertLabel}>Refreshing…</span>
                )}
              </div>
              {profileInvalid && (
                <div className={layoutStyles.errorBox} role="alert">
                  Stored personal profile is invalid. Disable profile to clear it, then save again.
                </div>
              )}

              {profileDraft && (
                <div className={pageStyles.editorCard}>
                  <SplitFieldEditor
                    // Group pages: full editable set + visibleFields filter (save keeps all overrides).
                    editableFields={
                      personalVisibleFields ? profileEditableFields : resolvedPersonalVisibleFields
                    }
                    visibleFields={personalVisibleFields}
                    visibleGroupLabel={personalGroupLabel}
                    draft={profileDraft}
                    idPrefix={`${baseId}-profile`}
                    onChange={setProfileFieldOverride}
                  />

                  {profilePresetKeys.length > 0 && (
                    <div className={pageStyles.revertRow}>
                      <span className={pageStyles.revertLabel}>Load from preset:</span>
                      {profilePresetKeys.map((key) => (
                        <button
                          key={`profile-preset-${key}`}
                          type="button"
                          className={pageStyles.buttonSecondary}
                          onClick={() => onLoadProfilePreset(key)}
                          disabled={profileSubmitting}
                        >
                          {key}
                        </button>
                      ))}
                      <button
                        type="button"
                        className={pageStyles.buttonSecondary}
                        onClick={onUseRuntimeBase}
                        disabled={profileSubmitting}
                      >
                        Use live defaults
                      </button>
                    </div>
                  )}

                  <div className={pageStyles.actions}>
                    <button
                      type="button"
                      className={pageStyles.buttonSecondary}
                      onClick={onResetProfileDraft}
                      disabled={profileSubmitting}
                    >
                      Reset draft
                    </button>
                    <button
                      type="button"
                      className={pageStyles.buttonPrimary}
                      onClick={() => void onSaveProfile()}
                      disabled={profileSubmitting || !profileHasDraft}
                    >
                      Save screener
                    </button>
                    <button
                      type="button"
                      className={pageStyles.buttonSecondary}
                      onClick={() => void onDisableProfile()}
                      disabled={profileSubmitting || (!profileActive && !profileInvalid)}
                    >
                      Disable profile
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}

          {!hideExperts &&
            (() => {
              const sharedBlock = (
                <>
                  <section id="shared-screener" aria-labelledby="settings-shared-screener">
                    <h2 id="settings-shared-screener" className={layoutStyles.sectionTitle}>
                      Shared defaults (everyone)
                    </h2>
                    <p className={pageStyles.editorIntro}>
                      Changes apply to every user. Preview before saving. Uncheck persist to
                      apply for this session only.
                    </p>
                    {draft && (
                      <div className={pageStyles.editorCard}>
                        <SplitFieldEditor
                          editableFields={editableFields}
                          draft={draft}
                          idPrefix={baseId}
                          onChange={setFieldOverride}
                        />

                        <div className={pageStyles.persistToggle}>
                          <label>
                            <input
                              type="checkbox"
                              checked={persist}
                              onChange={(e) => setPersist(e.target.checked)}
                            />{" "}
                            Save permanently to .env (uncheck for this session only)
                          </label>
                        </div>

                        {presetKeys.length > 0 && (
                          <div className={pageStyles.revertRow}>
                            <span className={pageStyles.revertLabel}>Revert draft to preset:</span>
                            {presetKeys.map((key) => (
                              <button
                                key={key}
                                type="button"
                                className={pageStyles.buttonSecondary}
                                onClick={() => onRevertToPreset(key)}
                                disabled={updateConfig.isPending}
                              >
                                {key}
                              </button>
                            ))}
                          </div>
                        )}

                        <div className={pageStyles.actions}>
                          <button
                            type="button"
                            className={pageStyles.buttonSecondary}
                            onClick={onResetDraft}
                            disabled={updateConfig.isPending}
                          >
                            Reset
                          </button>
                          <button
                            ref={previewButtonRef}
                            type="button"
                            className={pageStyles.buttonPrimary}
                            onClick={onOpenPreview}
                            disabled={updateConfig.isPending}
                          >
                            Preview changes ({diffRows.length})
                          </button>
                          <button
                            type="button"
                            className={pageStyles.buttonSecondary}
                            onClick={() => void refetch()}
                            disabled={fetching || updateConfig.isPending}
                          >
                            Refresh
                          </button>
                        </div>

                        {previewOpen && (
                          <ConfigDiffPreview
                            rows={diffRows}
                            persist={persist}
                            fieldLabels={FIELD_LABELS}
                            onConfirm={() => void onConfirmSave()}
                            onCancel={closePreview}
                            submitting={updateConfig.isPending}
                          />
                        )}
                      </div>
                    )}
                  </section>

                  <section id="live-snapshot" aria-labelledby="settings-live-snapshot">
                    <h2 id="settings-live-snapshot" className={layoutStyles.sectionTitle}>
                      Operator runtime snapshot
                    </h2>
                    <p className={pageStyles.editorIntro}>
                      Read-only view of remaining runtime knobs currently in effect. Fees and
                      venues have their own More item.
                    </p>
                    <ConfigAccordion config={data} mode={snapshotMode} />
                  </section>
                </>
              );

              // Dedicated Shared defaults page: flat content. Personal group pages hide this.
              if (hidePersonal) {
                return sharedBlock;
              }

              return (
                <details id="settings-experts" className={pageStyles.expertDetails}>
                  <summary className={pageStyles.expertSummary}>
                    For experts: shared defaults and operator runtime
                  </summary>
                  <div className={pageStyles.expertContent}>{sharedBlock}</div>
                </details>
              );
            })()}
        </>
      )}
    </div>
  );
};

export default SettingsScreenerPanel;
