import { useContext } from "react";
import { Link } from "react-router-dom";
import { QueryClientContext } from "@tanstack/react-query";
import pageStyles from "../../styles/Page.module.scss";
import styles from "./MorePage.module.scss";
import PageHeader from "../../components/PageHeader/PageHeader";
import { usePageTitle } from "../../hooks/usePageTitle";
import { useMePreferences } from "../../hooks/useMePreferences";
import { getMoreSections, MORE_SECTIONS, type MoreSection } from "../../lib/navigation";

const MorePageSections = ({ sections }: { sections: readonly MoreSection[] }) => {
  usePageTitle("More");

  return (
    <div className={`${pageStyles.page} ${styles.page}`}>
      <PageHeader title="More" />
      {sections.map((section) => (
        <section key={section.title} className={styles.section} aria-label={section.title}>
          <h2 className={styles.sectionTitle}>{section.title}</h2>
          <ul className={styles.list}>
            {section.items.map(({ to, label, description, icon: Icon }) => (
              <li key={to}>
                <Link to={to} state={{ from: "/more" }} className={styles.row}>
                  <Icon className={styles.icon} aria-hidden="true" />
                  <span>
                    <span className={styles.label}>{label}</span>
                    <span className={styles.description}>{description}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
};

const MorePageWithPreferences = () => {
  const { data } = useMePreferences();
  return <MorePageSections sections={getMoreSections(Boolean(data?.can_arm_live_entry))} />;
};

const MorePage = () => {
  const hasQueryClient = useContext(QueryClientContext) != null;
  if (!hasQueryClient) {
    return <MorePageSections sections={MORE_SECTIONS} />;
  }
  return <MorePageWithPreferences />;
};

export default MorePage;
