import pageStyles from "../../styles/Page.module.scss";
import styles from "./GlossaryPage.module.scss";
import PageHeader from "../../components/PageHeader/PageHeader";
import { usePageTitle } from "../../hooks/usePageTitle";
import { PLAIN_REASON_ENTRIES } from "../../lib/plainReasons";

/** Plain phrases for the checks a trader already sees on a deal. */
const GlossaryPage = () => {
  usePageTitle("Glossary");

  return (
    <div className={pageStyles.page}>
      <PageHeader
        title="Glossary"
        subtitle="The plain phrases the app uses for deal checks."
      />
      <div className={styles.tableWrap}>
        <table className={styles.table} aria-label="Plain phrases">
          <thead>
            <tr>
              <th scope="col">Code</th>
              <th scope="col">On screen</th>
            </tr>
          </thead>
          <tbody>
            {PLAIN_REASON_ENTRIES.map(({ code, phrase }) => (
              <tr key={code}>
                <th scope="row">
                  <code>{code}</code>
                </th>
                <td>{phrase}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default GlossaryPage;
