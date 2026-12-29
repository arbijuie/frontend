import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import pageStyles from "../../styles/Page.module.scss";
import styles from "./DisplayAlertsPage.module.scss";
import PageHeader from "../../components/PageHeader/PageHeader";
import StylePresetEditor from "../../components/StylePresetEditor/StylePresetEditor";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useConfig } from "../../hooks/useConfig";
import { useMePreferences } from "../../hooks/useMePreferences";
import { useUpdateMePreferences } from "../../hooks/useUpdateMePreferences";
import {
  useTelegramSubscription,
  useUpdateTelegramSubscription,
} from "../../hooks/useTelegramSubscription";
import { parseDealKey, removeHiddenDeal } from "../../lib/hiddenDeals";
import CoinLogo from "../../components/CoinLogo/CoinLogo";
import Switch from "../../components/Switch/Switch";
import HelpTooltip from "../../components/HelpTooltip/HelpTooltip";

/**
 * Display & alerts (More → Settings group 1): Notifications, Hidden deals, then Style.
 * Style picks the same presets as Deals and edits remaining personal fields.
 * Score, hold, order, slip, and max diff APR are edited on Deals → For experts.
 */
const DisplayAlertsPage = () => {
  usePageTitle("Display & alerts");
  const { hash } = useLocation();
  const config = useConfig();
  const mePreferences = useMePreferences();
  const updateMePreferences = useUpdateMePreferences();
  const telegramSubscription = useTelegramSubscription();
  const updateTelegramSubscription = useUpdateTelegramSubscription();
  const [notifyError, setNotifyError] = useState<string | null>(null);
  const [hiddenDealsError, setHiddenDealsError] = useState<string | null>(null);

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

  const preferences = mePreferences.data;
  const stylesReady = Boolean(config.data && preferences);
  const hiddenDeals = preferences?.hidden_deals ?? [];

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
        title="Display & alerts"
        subtitle="Notifications, hidden deals, and style for your account."
      />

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
          <div className={styles.switchRow}>
            <label className={styles.switchLabel}>
              <Switch
                checked={telegramSubscription.subscribed}
                disabled={updateTelegramSubscription.isPending}
                onChange={(event) => toggleNotifications(event.target.checked)}
              />
              Tell me when a deal is ready
            </label>
            <HelpTooltip
              label="Tell me when a deal is ready"
              text={
                telegramSubscription.subscribed
                  ? "We will message you in Telegram when a deal becomes ready."
                  : "Turn this on to get a Telegram message when a deal becomes ready."
              }
              placement="field"
            />
          </div>
        ) : telegramSubscription.available ? (
          <p className={styles.note}>
            Open ARBBIT inside Telegram to turn on alerts here, or send /subscribe to the bot.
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

      <section id="style" aria-labelledby="settings-style">
        <h2 id="settings-style" className={pageStyles.sectionTitle}>
          Style
        </h2>
        {config.loading || mePreferences.loading ? (
          <p className={styles.note}>Loading your style…</p>
        ) : !stylesReady ? (
          <p className={styles.note}>
            Styles cannot be changed until your profile and the runtime settings load.
          </p>
        ) : (
          config.data &&
          preferences && <StylePresetEditor config={config.data} preferences={preferences} />
        )}
      </section>
    </div>
  );
};

export default DisplayAlertsPage;
