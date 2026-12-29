import type { InputHTMLAttributes } from "react";
import styles from "./Switch.module.scss";

type SwitchProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "role" | "className">;

/** Shared on/off switch for settings booleans. */
const Switch = (props: SwitchProps) => (
  <input {...props} type="checkbox" role="switch" className={styles.switch} />
);

export default Switch;
