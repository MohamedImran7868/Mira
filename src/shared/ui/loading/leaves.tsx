import styles from "./leaves.module.css";

/** Three leaves that breathe while something is on its way. They take the colour of the words around them. */
export const Leaves = () => (
  <span className={styles.leaves} aria-hidden="true">
    <i />
    <i />
    <i />
  </span>
);
