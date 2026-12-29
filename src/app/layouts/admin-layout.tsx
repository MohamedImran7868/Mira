import { Outlet } from "react-router";
import styles from "./admin-layout.module.css";
import { Header } from "./header";
import { Menu } from "./menu";

/** The header lies on top of each page's console, so the two share one sky. */
export const AdminLayout = () => (
  <>
    <div className={styles.header} data-console>
      <Header />
    </div>
    <div id="page" className={styles.page}>
      <Outlet />
    </div>
    <div data-console className={styles.tabs}>
      <Menu isBottom />
    </div>
  </>
);
