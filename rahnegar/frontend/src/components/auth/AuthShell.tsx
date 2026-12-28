import type { ReactNode } from "react";
import { Picture } from "@/components/ui";
import styles from "./Auth.module.css";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className={`wrap page ${styles.layout}`}>
      <div className={styles.image} aria-hidden="true">
        <Picture image="hero" alt="" />
        <div className={styles.copy}>
          <div className="eyebrow">
            <i /> ره‌نگار
          </div>
          <h1>
            سفر بعدی‌ات
            <br />
            از اینجا شروع می‌شود.
          </h1>
          <p>مسیرهای دلخواه و خاطره‌های سفرت را یک‌جا نگه دار.</p>
        </div>
      </div>
      <section className={`panel ${styles.form}`}>{children}</section>
    </div>
  );
}
