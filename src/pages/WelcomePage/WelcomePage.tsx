import { preservedHiddenOverrides } from "../../lib/runbookPreferences";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import pageStyles from "../../styles/Page.module.scss";
import styles from "./WelcomePage.module.scss";
import { hasRuntimeAuth } from "../../api/config";
import { useConfig } from "../../hooks/useConfig";
import { useMePreferences } from "../../hooks/useMePreferences";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useUpdateMePreferences } from "../../hooks/useUpdateMePreferences";
import { modeForPreset } from "../../lib/productModes";
import { WELCOME_HINT_KEY } from "../../components/WelcomeHint/WelcomeHint";
import {
  DEFAULT_WELCOME_STYLE,
  WELCOME_STEPS,
  WELCOME_STYLE_CHOICES,
  WELCOME_STYLE_PRESETS,
  type WelcomeStylePreset,
} from "./welcomeSteps";

const LAST = WELCOME_STEPS.length - 1;

function isWelcomeStylePreset(value: string | null | undefined): value is WelcomeStylePreset {
  return Boolean(value && (WELCOME_STYLE_PRESETS as readonly string[]).includes(value));
}

function safeReturnPath(state: unknown): string {
  const from =
    state && typeof state === "object" && "from" in state
      ? (state as { from?: unknown }).from
      : undefined;
  if (typeof from === "string" && from.startsWith("/") && !from.startsWith("//") && from !== "/welcome") {
    return from;
  }
  return "/";
}

function markWelcomeDone() {
  try {
    window.localStorage.setItem(WELCOME_HINT_KEY, "1");
  } catch {
    // storage unavailable: the hint simply shows again next time
  }
}

/** Three short screens: what the app does, three risks, then a style choice. */
const WelcomePage = () => {
  usePageTitle("Getting started");
  const location = useLocation();
  const authed = hasRuntimeAuth();
  const { data: config } = useConfig();
  const { data: preferences } = useMePreferences({ enabled: authed });
  const [current, setCurrent] = useState(0);
  const [pickedStyle, setPickedStyle] = useState<WelcomeStylePreset | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const movedRef = useRef(false);
  const navigate = useNavigate();
  const updateMePreferences = useUpdateMePreferences();
  const step = WELCOME_STEPS[current];
  const savedStyle = isWelcomeStylePreset(preferences?.selected_preset)
    ? preferences.selected_preset
    : DEFAULT_WELCOME_STYLE;
  const style = pickedStyle ?? savedStyle;
  const styleChoice = WELCOME_STYLE_CHOICES.find((choice) => choice.preset === style);
  const hasExistingOverrides = Object.keys(preferences?.runbook_overrides ?? {}).length > 0;
  const isRealMoneyServer = config?.exec_enabled === true && config.exec_dry_run === false;
  const saving = updateMePreferences.isPending;

  useEffect(() => {
    if (movedRef.current) headingRef.current?.focus();
  }, [current]);

  const goTo = (index: number) => {
    movedRef.current = true;
    setCurrent(index);
  };

  const finish = async (writeStyle: boolean) => {
    setSaveError(null);
    if (authed) {
      const tutorial = {
        welcome_hint_dismissed: true,
        welcome_completed: true,
      };
      // Preserve custom Config overrides when the user did not change their style choice.
      const shouldWriteStyle = writeStyle && (!hasExistingOverrides || pickedStyle !== null);
      try {
        await updateMePreferences.mutateAsync(
          shouldWriteStyle ? {
              preset: style,
              runbook_overrides: preservedHiddenOverrides(preferences),
              tutorial,
            } : { tutorial }
        );
      } catch (error) {
        setSaveError(error instanceof Error ? error.message : "Could not save your choice");
        return;
      }
    }
    markWelcomeDone();
    navigate(safeReturnPath(location.state), { replace: true });
  };

  return (
    <div className={`${pageStyles.page} ${styles.page}`}>
      <div className={styles.top}>
        <ol className={styles.dots} aria-label="Guide progress">
          {WELCOME_STEPS.map((item, index) => (
            <li key={item.eyebrow}>
              <button
                type="button"
                className={styles.dot}
                aria-label={`Step ${index + 1}: ${item.eyebrow}`}
                aria-current={index === current ? "step" : undefined}
                onClick={() => goTo(index)}
              />
            </li>
          ))}
        </ol>
        <button
          type="button"
          className={styles.skip}
          onClick={() => void finish(false)}
          disabled={saving}
        >
          Skip
        </button>
      </div>

      <section className={styles.panel} aria-labelledby="welcome-step-title">
        <p className={styles.eyebrow}>
          {current + 1} of {WELCOME_STEPS.length} · {step.eyebrow}
        </p>
        <h1 id="welcome-step-title" ref={headingRef} tabIndex={-1} className={styles.title}>
          {step.title}
        </h1>
        <p className={styles.intro}>{step.intro}</p>

        {current === LAST ? (
          <>
            <fieldset className={styles.choices} aria-describedby="welcome-style-effect">
              <legend className={styles.legend}>Style</legend>
              {WELCOME_STYLE_CHOICES.map((choice) => {
                const label = modeForPreset(choice.preset)?.label;
                if (!label) return null;
                return (
                  <label key={choice.preset} className={styles.choice}>
                    <input
                      className={styles.choiceInput}
                      type="radio"
                      name="welcome-style"
                      value={choice.preset}
                      checked={style === choice.preset}
                      onChange={() => setPickedStyle(choice.preset)}
                    />
                    <span className={styles.choiceName}>{label}</span>
                  </label>
                );
              })}
            </fieldset>
            <p className={styles.effect} id="welcome-style-effect">
              {styleChoice?.effect}
            </p>
            {hasExistingOverrides && (
              <p className={styles.overrideNote}>
                {pickedStyle !== null
                  ? "Picking a new style resets your saved custom settings."
                  : "Your saved custom settings stay intact unless you pick a different style."}
              </p>
            )}
            {isRealMoneyServer ? (
              <p className={styles.liveMode}>
                Real money mode is active on this server. Live trades still ask you to confirm the
                risks first.
              </p>
            ) : (
              <p className={styles.testMode}>Test mode is on. No real money is used.</p>
            )}
          </>
        ) : (
          <ul className={styles.points}>
            {step.points.map((point) => (
              <li
                key={point.term}
                className={`${styles.point} ${point.tone ? styles[point.tone] : ""}`}
              >
                <span className={styles.term}>{point.term}</span>
                <span className={styles.text}>{point.text}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {saveError ? (
        <p className={styles.saveError} role="alert">
          {saveError}
        </p>
      ) : null}

      <div className={styles.actions}>
        {current > 0 ? (
          <button type="button" className={styles.secondary} onClick={() => goTo(current - 1)}>
            Back
          </button>
        ) : (
          <span />
        )}
        {current < LAST ? (
          <button type="button" className={styles.primary} onClick={() => goTo(current + 1)}>
            Next
          </button>
        ) : (
          <button
            type="button"
            className={styles.primary}
            onClick={() => void finish(true)}
            disabled={saving}
          >
            Start in test mode
          </button>
        )}
      </div>

      {current === LAST && (
        <p className={styles.more}>
          Want the details? Read <Link to="/learn/how-it-works">How it works</Link> or run{" "}
          <Link to="/learn/onboarding">Check connection</Link> under For experts.
        </p>
      )}
    </div>
  );
};

export default WelcomePage;
