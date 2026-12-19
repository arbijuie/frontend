import { useEffect, useId, useState } from "react";
import { useLocation } from "react-router-dom";
import pageStyles from "../../styles/Page.module.scss";
import styles from "./DisplayAlertsPage.module.scss";
import PageHeader from "../../components/PageHeader/PageHeader";
import ModeCard from "../../components/ModeCard/ModeCard";
import NumericControl from "../../components/NumericControl/NumericControl";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useConfig } from "../../hooks/useConfig";
import { useMePreferences } from "../../hooks/useMePreferences";
import { useUpdateMePreferences } from "../../hooks/useUpdateMePreferences";
import {
  useTelegramSubscription,
  useUpdateTelegramSubscription,
} from "../../hooks/useTelegramSubscription";
import { buildPresets, type Preset } from "../../lib/presets";
import {
  PRODUCT_MODES,
  PRESET_THRESHOLD_CONTROL_META,
  PRESET_THRESHOLD_FIELDS,
  describePresetThresholds,
} from "../../lib/productModes";
import { fieldHelp, fieldLabel } from "../../lib/settingsLabels";
import { parseDealKey, removeHiddenDeal } from "../../lib/hiddenDeals";
import CoinLogo from "../../components/CoinLogo/CoinLogo";
import type { RunbookPreferenceValue } from "../../api/me-preferences";

const OVERRIDE_EPSILON = 0.001;

function nearlyEqual(a: number, b: number): boolean {
  return Math.abs(a - b) < OVERRIDE_EPSILON;
}

function asFiniteNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

/**
 * Display & alerts (More → Settings): Style, style-threshold editors, Notifications,
 * Hidden deals. Picking a style fills preset fields and clears overrides; steppers/sliders
 * write personal `runbook_overrides` (manual wins). Screener stays on temporary `/settings`.
 */
const DisplayAlertsPage = () => {
  usePageTitle("Display & alerts");
  const baseId = useId();
  const { hash } = useLocation();
  const config = useConfig();
  const mePreferences = useMePreferences();
  const updateMePreferences = useUpdateMePreferences();
  const telegramSubscription = useTelegramSubscription();
  const updateTelegramSubscription = useUpdateTelegramSubscription();
  const [applyingPresetKey, setApplyingPresetKey] = useState<string | null>(null);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [thresholdError, setThresholdError] = useState<string | null>(null);
  const [notifyError, setNotifyError] = useState<string | null>(null);
  const [hiddenDealsError, setHiddenDealsError] = useState<string | null>(null);
  const [savingField, setSavingField] = useState<string | null>(null);

  useEffect(() => {
    const id = hash.replace(/^#/, "");
    if (!id) return;

    let cancelled = false;
    const tryScroll = (): boolean => {
      const target = document.getElementById(id);
      if (!target || typeof target.scrollIntoView !== "function") {
        return false;
      }
      target.scrollIntoView();
      return true;
    };

    if (tryScroll()) {
      return;
    }

    const timers = [0, 50, 150, 400].map((ms) =>
      window.setTimeout(() => {
        if (!cancelled) {
          tryScroll();
        }
      }, ms)
    );

    return () => {
      cancelled = true;
      for (const timer of timers) {
        window.clearTimeout(timer);
      }
    };
  }, [hash, config.data, mePreferences.data]);

  const presets = config.data ? buildPresets(config.data) : [];
  const presetByKey = new Map(presets.map((preset) => [preset.key, preset]));
  const modes = PRODUCT_MODES.flatMap((mode) => {
    const preset = presetByKey.get(mode.preset);
    return preset ? [{ mode, preset }] : [];
  });
  const preferences = mePreferences.data;
  const hasOverrides = Object.keys(preferences?.runbook_overrides ?? {}).length > 0;
  const stylesReady = Boolean(config.data && preferences);
  const hiddenDeals = preferences?.hidden_deals ?? [];
  const selectedPresetValues =
    preferences?.selected_preset != null
      ? (presetByKey.get(preferences.selected_preset)?.values ?? null)
      : null;

  const thresholdFields = PRESET_THRESHOLD_FIELDS.filter((field) => {
    const meta = PRESET_THRESHOLD_CONTROL_META[field];
    if (!meta) return false;
    const effective = asFiniteNumber(preferences?.effective_runbook_values?.[field]);
    const fromPreset = asFiniteNumber(selectedPresetValues?.[field]);
    const fromConfig = asFiniteNumber(config.data?.[field as keyof typeof config.data]);
    return effective !== null || fromPreset !== null || fromConfig !== null;
  });

  const resolveFieldValue = (field: string): number | null => {
    const effective = asFiniteNumber(preferences?.effective_runbook_values?.[field]);
    if (effective !== null) return effective;
    const fromPreset = asFiniteNumber(selectedPresetValues?.[field]);
    if (fromPreset !== null) return fromPreset;
    return asFiniteNumber(config.data?.[field as keyof typeof config.data]);
  };

  const resolveBaseValue = (field: string): number | null => {
    const fromPreset = asFiniteNumber(selectedPresetValues?.[field]);
    if (fromPreset !== null) return fromPreset;
    return asFiniteNumber(config.data?.[field as keyof typeof config.data]);
  };

  const applyPreset = (preset: Preset) => {
    setApplyError(null);
    setThresholdError(null);
    setApplyingPresetKey(preset.key);
    void (async () => {
      try {
        await updateMePreferences.mutateAsync({
          preset: preset.key,
          runbook_overrides: {},
        });
      } catch (error) {
        setApplyError(error instanceof Error ? error.message : "Failed to apply mode");
      } finally {
        setApplyingPresetKey(null);
      }
    })();
  };

  const commitThreshold = (field: string, nextValue: number) => {
    if (!preferences) return;
    setThresholdError(null);
    setSavingField(field);
    const base = resolveBaseValue(field);
    const nextOverrides: Record<string, RunbookPreferenceValue> = {
      ...preferences.runbook_overrides,
    };
    if (base !== null && nearlyEqual(nextValue, base)) {
      delete nextOverrides[field];
    } else {
      nextOverrides[field] = nextValue;
    }

    void (async () => {
      try {
        await updateMePreferences.mutateAsync({
          runbook_overrides: nextOverrides,
        });
      } catch (error) {
        setThresholdError(
          error instanceof Error ? error.message : "Could not update style thresholds"
        );
      } finally {
        setSavingField(null);
      }
    })();
  };

  const toggleNotifications = (nextEnabled: boolean) => {
    setNotifyError(null);
    void (async () => {
      try {
        await updateTelegramSubscription.mutateAsync(nextEnabled);
      } catch (error) {
        setNotifyError(
          error instanceof Error ? error.message : "Could not update Telegram alerts"
        );
      }
    })();
  };

  const unhideDeal = (key: string) => {
    setHiddenDealsError(null);
    void (async () => {
      try {
        await updateMePreferences.mutateAsync({
          hidden_deals: removeHiddenDeal(hiddenDeals, key),
        });
      } catch (error) {
        setHiddenDealsError(error instanceof Error ? error.message : "Could not unhide deal");
      }
    })();
  };

  const unhideAllDeals = () => {
    setHiddenDealsError(null);
    void (async () => {
      try {
        await updateMePreferences.mutateAsync({ hidden_deals: [] });
      } catch (error) {
        setHiddenDealsError(error instanceof Error ? error.message : "Could not unhide deals");
      }
    })();
  };

  const thresholdsBusy =
    applyingPresetKey !== null || savingField !== null || updateMePreferences.isPending;

  return (
    <div className={pageStyles.page}>
      <PageHeader
        title="Display & alerts"
        subtitle="Style, style thresholds, notifications, and hidden deals for your account."
      />
      {applyError && (
        <div className={pageStyles.errorBox} role="alert">
          {applyError}
        </div>
      )}

      <section id="style" aria-labelledby="settings-style">
        <h2 id="settings-style" className={pageStyles.sectionTitle}>
          Style
        </h2>
        <p className={styles.note}>
          A style fills the related thresholds below from its preset and clears manual overrides.
          Every field stays editable afterward — your overrides win over the preset. Shared
          defaults for other users do not change.
        </p>
        {config.loading || mePreferences.loading ? (
          <p className={styles.note}>Loading your style…</p>
        ) : !stylesReady ? (
          <p className={styles.note}>
            Styles cannot be changed until your profile and the runtime settings load.
          </p>
        ) : (
          <>
            {preferences && preferences.selected_preset !== null && hasOverrides && (
              <p className={styles.note}>
                Your profile adds manual overrides on top of this style. Applying a style clears
                them.
              </p>
            )}
            <div className={styles.grid}>
              {modes.map(({ mode, preset }) => (
                <ModeCard
                  key={mode.key}
                  mode={mode}
                  thresholds={describePresetThresholds(preset.values)}
                  action={{
                    isActive: preferences?.selected_preset === preset.key,
                    isApplying: applyingPresetKey === preset.key,
                    isDisabled: applyingPresetKey !== null,
                    onApply: () => applyPreset(preset),
                  }}
                />
              ))}
            </div>
          </>
        )}
      </section>

      <section id="style-thresholds" aria-labelledby="settings-style-thresholds">
        <h2 id="settings-style-thresholds" className={pageStyles.sectionTitle}>
          Style thresholds
        </h2>
        <p className={styles.note}>
          Nudge with +/− or the slider. Changes save as personal overrides on top of your style.
        </p>
        {thresholdError && (
          <div className={pageStyles.errorBox} role="alert">
            {thresholdError}
          </div>
        )}
        {!stylesReady ? (
          <p className={styles.note}>Thresholds load with your style.</p>
        ) : thresholdFields.length === 0 ? (
          <p className={styles.note}>No style threshold fields are available yet.</p>
        ) : (
          <div className={styles.thresholdGrid}>
            {thresholdFields.map((field) => {
              const meta = PRESET_THRESHOLD_CONTROL_META[field];
              const value = resolveFieldValue(field);
              if (!meta || value === null) return null;
              return (
                <NumericControl
                  key={field}
                  id={`${baseId}-${field}`}
                  label={fieldLabel(field)}
                  help={fieldHelp(field)}
                  value={value}
                  meta={meta}
                  disabled={thresholdsBusy}
                  overridden={Object.prototype.hasOwnProperty.call(
                    preferences?.runbook_overrides ?? {},
                    field
                  )}
                  onCommit={(next) => commitThreshold(field, next)}
                />
              );
            })}
          </div>
        )}
      </section>

      <section id="notifications" aria-labelledby="settings-notifications">
        <h2 id="settings-notifications" className={pageStyles.sectionTitle}>
          Notifications
        </h2>
        {notifyError && (
          <div className={pageStyles.errorBox} role="alert">
            {notifyError}
          </div>
        )}
        {telegramSubscription.loading ? (
          <p className={styles.note}>Checking Telegram alerts…</p>
        ) : telegramSubscription.available && telegramSubscription.canManage ? (
          <>
            <label className={styles.switchRow}>
              <input
                type="checkbox"
                role="switch"
                checked={telegramSubscription.subscribed}
                disabled={updateTelegramSubscription.isPending}
                onChange={(event) => toggleNotifications(event.target.checked)}
              />
              Tell me when a deal is ready
            </label>
            <p className={styles.note}>
              {telegramSubscription.subscribed
                ? "We will message you in Telegram when a deal becomes ready."
                : "Turn this on to get a Telegram message when a deal becomes ready."}
            </p>
          </>
        ) : telegramSubscription.available ? (
          <p className={styles.note}>
            Open Arbijuie inside Telegram to turn on alerts here, or send /subscribe to the bot.
          </p>
        ) : (
          <p className={styles.note}>Telegram alerts are turned off on this server.</p>
        )}
      </section>

      <section id="hidden-deals" aria-labelledby="settings-hidden-deals">
        <h2 id="settings-hidden-deals" className={pageStyles.sectionTitle}>
          Hidden deals
        </h2>
        {hiddenDealsError && (
          <div className={pageStyles.errorBox} role="alert">
            {hiddenDealsError}
          </div>
        )}
        {mePreferences.loading && !preferences ? (
          <p className={styles.note}>Loading hidden deals…</p>
        ) : hiddenDeals.length === 0 ? (
          <p className={styles.note}>No hidden deals.</p>
        ) : (
          <>
            <p className={styles.note}>
              Hidden deals stay out of your Deals list until you restore them here.
            </p>
            <ul className={styles.hiddenList}>
              {hiddenDeals.map((key) => {
                const parsed = parseDealKey(key);
                const label = parsed
                  ? `${parsed.symbol} (${parsed.long} to ${parsed.short})`
                  : key;
                return (
                  <li key={key} className={styles.hiddenItem}>
                    <div className={styles.hiddenLabel}>
                      <span className={styles.hiddenSymbol}>
                        {parsed && <CoinLogo symbol={parsed.symbol} />}
                        {parsed ? parsed.symbol : key}
                      </span>
                      {parsed && (
                        <span className={styles.hiddenRoute}>
                          Buy on {parsed.long} → Sell on {parsed.short}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      className={styles.unhideButton}
                      aria-label={`Unhide ${label}`}
                      disabled={updateMePreferences.isPending}
                      onClick={() => unhideDeal(key)}
                    >
                      Unhide
                    </button>
                  </li>
                );
              })}
            </ul>
            {hiddenDeals.length > 1 && (
              <button
                type="button"
                className={styles.unhideAllButton}
                disabled={updateMePreferences.isPending}
                onClick={unhideAllDeals}
              >
                Unhide all
              </button>
            )}
          </>
        )}
      </section>
    </div>
  );
};

export default DisplayAlertsPage;
