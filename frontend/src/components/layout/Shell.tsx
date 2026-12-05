"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { brand } from "@/lib/data";
import { useStore } from "@/lib/state";
import { usePathname } from "next/navigation";
import { Icon, Action } from "../ui/Primitives";
import styles from "./Shell.module.css";

const links = [
  ["/", "خانه"],
  ["/places", "مکان‌ها"],
  ["/plans", "پلن‌کارت‌ها"],
  ["/explore", "اکسپلور"],
];

export function Shell({ children }: { children: ReactNode }) {
  const section = usePathname().split("/")[1] || "home";
  const [menu, open] = useState(false);
  const { data } = useStore();

  return (
    <>
      <a href="#main" className="skip">
        رفتن به محتوا
      </a>

      <header className="top">
        <div className="wrap top-inner">
          <Link className="brand" href="/" aria-label="ره‌نگار">
            <span>
              <Icon name="mountain" />
            </span>

            <div className={styles.brandWordmark}>
              <div className={styles.brandPersian}>{brand}</div>
              <div className={styles.brandEnglish}>rahnegar</div>
            </div>
          </Link>

          <nav aria-label="منوی اصلی" className={menu ? "nav open" : "nav"}>
            {links.map(([href, label]) => (
              <Link
                key={href}
                onClick={() => open(false)}
                aria-current={
                  href === (section === "home" ? "/" : "/" + section)
                    ? "page"
                    : undefined
                }
                href={href}
              >
                {label}
              </Link>
            ))}

            <Link
              className="mobile-only"
              href="/builder"
              onClick={() => open(false)}
            >
              ساخت پلن سفر
            </Link>
          </nav>

          <div className="row header-actions">
            {data.user ? (
              <div className={styles.profileMenu}>
                <Action href="/profile" secondary>
                  <Icon name="user-round" />
                  پروفایل
                  <Icon name="chevron-down" />
                </Action>

                <nav
                  className={styles.profileDropdown}
                  aria-label="منوی پروفایل"
                >
                  <Link href="/profile">
                    <Icon name="user-round" />
                    اطلاعات حساب
                  </Link>

                  <Link href="/saved">
                    <Icon name="bookmark" />
                    ذخیره‌ها
                  </Link>

                  <Link href="/plans">
                    <Icon name="map" />
                    پلن‌کارت‌ها
                  </Link>

                  <Link href="/explore">
                    <Icon name="notebook-pen" />
                    سفرنامه‌ها
                  </Link>
                </nav>
              </div>
            ) : (
              <Action href="/auth" secondary>
                ورود / ثبت‌نام
              </Action>
            )}

            <button
              className="icon-button menu"
              aria-label="منو"
              aria-expanded={menu}
              onClick={() => open(!menu)}
              type="button"
            >
              <Icon name="menu" />
            </button>
          </div>
        </div>
      </header>

      <main id="main">{children}</main>

      <footer className={styles.footer}>
        <div className={`wrap ${styles.footerContent}`}>
          <section className={styles.footerBrand} aria-label="درباره ره‌نگار">
            <Link
              className={`brand ${styles.footerLogo}`}
              href="/"
              aria-label="ره‌نگار"
            >
              <span className={styles.footerBrandIcon}>
                <Icon name="mountain" />
              </span>

              <span className={styles.brandWordmark}>
                <span className={styles.brandPersian}>{brand}</span>
                <span className={styles.brandEnglish}>rahnegar</span>
              </span>
            </Link>

            <p className={styles.footerDescription}>
              مقصدهای ایران و روایت‌هایی از راه
            </p>
          </section>

          <section className={styles.footerColumn}>
            <h2 className={styles.footerHeading}>
              <Icon name="compass" />
              مسیرهای ره‌نگار
            </h2>
            <nav
              className={styles.footerLinks}
              aria-label="پیوندهای پایین صفحه"
            >
              <Link href="/places">
                <Icon name="map-pin" />
                کشف مکان‌ها
              </Link>
              <Link href="/builder">
                <Icon name="map" />
                ساخت پلن
              </Link>
              <Link href="/history">
                <Icon name="history" />
                سوابق سفر
              </Link>
              <Link href="/profile">
                <Icon name="user-round" />
                پروفایل
              </Link>
            </nav>
          </section>

          <section className={styles.footerColumn}>
            <h2 className={styles.footerHeading}>
              <Icon name="footprints" />
              همراه سفر تو
            </h2>
            <p className={styles.footerDescription}>
              کشف مقصدها، ساخت برنامه و ثبت روایت‌های شخصی.
            </p>
            <Link className={styles.footerExploreLink} href="/explore">
              خواندن سفرنامه‌ها
              <Icon name="arrow-left" />
            </Link>
          </section>
        </div>

        <div className={`wrap ${styles.footerBottom}`}>
          <span>ره‌نگار · هر راه، داستانی دارد.</span>
          <span>پروژه گردشگری و برنامه‌ریزی سفر</span>
        </div>
      </footer>
    </>
  );
}
