import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import pageStyles from "../../styles/Page.module.scss";
import styles from "./TraderSettingsPage.module.scss";
import PageHeader from "../../components/PageHeader/PageHeader";
import ModeCard from "../../components/ModeCard/ModeCard";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useConfig } from "../../hooks/useConfig";
import { useMePreferences } from "../../hooks/useMePreferences";
import { useUpdateMePreferences } from "../../hooks/useUpdateMePreferences";
import {
  useTelegramSubscription,
  useUpdateTelegramSubscription,
} from "../../hooks/useTelegramSubscription";
import { buildPresets, type Preset } from "../../lib/presets";
import { PRODUCT_MODES, describePresetThresholds } from "../../lib/productModes";
import { parseDealKey, removeHiddenDeal } from "../../lib/hiddenDeals";
import CoinLogo from "../../components/CoinLogo/CoinLogo";
import SettingsScreenerPanel from "../SettingsScreenerPanel/SettingsScreenerPanel";

/**
 * Unified Settings: style, notifications, hidden deals, and screener thresholds.
 * Style applies a product mode to the personal profile (clears manual overrides).
 * Shared defaults and the live fee/venue snapshot sit under a collapsed For experts block.
 */
const TraderSettingsPage = () => {
  usePageTitle("Settings");
  const { hash } = useLocation();
  const config = useConfig();
  const mePreferences = useMePreferences();
  const updateMePreferences = useUpdateMePreferences();
  const telegramSubscription = useTelegramSubscription();
  const updateTelegramSubscription = useUpdateTelegramSubscription();
  const [applyingPresetKey, setApplyingPresetKey] = useState<string | null>(null);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [notifyError, setNotifyError] = useState<string | null>(null);
  const [hiddenDealsError, setHiddenDealsError] = useState<string | null>(null);
  /** Remount screener panel after style apply so unsaved profile drafts cannot stick. */
  const [screenerResetKey, setScreenerResetKey] = useState(0);

  // Hash targets like #screener mount only after config loads; retry until present.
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

  const applyPreset = (preset: Preset) => {
    setApplyError(null);
    setApplyingPresetKey(preset.key);
    void (async () => {
      try {
        await updateMePreferences.mutateAsync({
          preset: preset.key,
          runbook_overrides: {},
        });
        // Drop any unsaved screener field drafts mounted below Style.
        setScreenerResetKey((key) => key + 1);
      } catch (error) {
        setApplyError(error instanceof Error ? error.message : "Failed to apply mode");
      } finally {
        setApplyingPresetKey(null);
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

  return (
    <div className={pageStyles.page}>
      <PageHeader
        title="Settings"
        subtitle="Style, alerts, screener filters, and hidden deals."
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
          Sets the preset base for your screener. Applying a style clears personal field
          overrides and does not change shared defaults for other users.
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

      <SettingsScreenerPanel key={screenerResetKey} />
    </div>
  );
};

export default TraderSettingsPage;
