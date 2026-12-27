import { Link } from "react-router-dom";
import pageStyles from "../../styles/Page.module.scss";
import styles from "./HowItWorksPage.module.scss";
import PageHeader from "../../components/PageHeader/PageHeader";
import { usePageTitle } from "../../hooks/usePageTitle";
import { COST_ITEMS, VERDICTS } from "../../lib/howItWorks";
import { PRODUCT_MODES } from "../../lib/productModes";

/** Trader explanation of a deal, verdicts, costs, and styles. About content lives here. */
const HowItWorksPage = () => {
  usePageTitle("How it works");

  return (
    <div className={pageStyles.page}>
      <PageHeader
        title="How it works"
        subtitle="Buy on one exchange, sell on another, and keep the payout difference after fees."
      />

      <h2 className={pageStyles.sectionTitle}>What a deal is</h2>
      <p className={styles.lead}>
        The app looks for the same coin on two exchanges. You buy where the payout is cheaper and
        sell where it pays more. Price moves on one side are cancelled by the other. What you keep
        is the payout difference after fees.
      </p>

      <h2 className={pageStyles.sectionTitle}>What the verdicts mean</h2>
      <ul className={styles.verdicts} aria-label="Route verdicts">
        {VERDICTS.map(({ key, label, text }) => (
          <li key={key} className={`${styles.verdict} ${styles[key]}`}>
            <h3 className={styles.verdictLabel}>
              <Link
                to={`/?status=${key}`}
                className={styles.verdictLink}
                aria-label={`${label}: show ${key} deals`}
              >
                {label}
              </Link>
            </h3>
            <p className={styles.stepText}>{text}</p>
          </li>
        ))}
      </ul>

      <h2 className={pageStyles.sectionTitle}>What comes off the income</h2>
      <ul className={styles.costs} aria-label="Costs deducted from the edge">
        {COST_ITEMS.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <h2 className={pageStyles.sectionTitle}>Styles</h2>
      <p className={styles.lead}>
        Careful, Balanced, and Bold change how many deals you see. You choose a style in Getting
        started or Display & alerts. Discovery stays off the default picker.
      </p>
      <ul className={styles.costs} aria-label="Trading styles">
        {PRODUCT_MODES.filter((mode) => mode.key !== "discovery").map((mode) => (
          <li key={mode.key}>
            <strong>{mode.label}.</strong> {mode.summary}
          </li>
        ))}
      </ul>

      <h2 className={pageStyles.sectionTitle}>What it does not do</h2>
      <p className={styles.lead}>
        The public list is not a promise of profit. Opening stays in test mode on first run. Real
        money stays out of that path. Expert tools live under More, For experts.
      </p>
      <p className={styles.lead}>
        <Link to="/">See deals</Link>
      </p>
    </div>
  );
};

export default HowItWorksPage;
