import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import styles from "./EmptyState.module.scss";

interface EmptyStateProps {
  title: string;
  description?: string;
  actionHref?: string;
  actionLabel?: string;
  children?: ReactNode;
}

const EmptyState = ({ title, description, actionHref, actionLabel, children }: EmptyStateProps) => {
  return (
    <div className={styles.wrapper}>
      <div className={styles.title}>{title}</div>
      {description && <div className={styles.description}>{description}</div>}
      {children && <div className={styles.extra}>{children}</div>}
      {actionHref && actionLabel && (
        <Link className={styles.action} to={actionHref}>
          {actionLabel}
        </Link>
      )}
    </div>
  );
};

export default EmptyState;
