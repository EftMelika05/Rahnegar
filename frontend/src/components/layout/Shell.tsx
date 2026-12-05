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
            <Action href={data.user ? "/active-trip" : "/auth"} secondary>
              {data.user ? "سفر من" : "ورود / ثبت‌نام"}
            </Action>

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

      <footer>
        <div className="wrap foot">
          <div>
            <Link className="brand" href="/">
              <span>
                <Icon name="mountain" />
              </span>

              <span className={styles.brandWordmark}>
                <span className={styles.brandPersian}>{brand}</span>
                <span className={styles.brandEnglish}>rahnegar</span>
              </span>
            </Link>

            <p>مقصدهای ایران و روایت‌هایی از راه</p>
          </div>

          <div className="footer-column">
            <strong>مسیرهای ره‌نگار</strong>
            <nav aria-label="پیوندهای پایین صفحه">
              <Link href="/places">کشف مکان‌ها</Link>
              <Link href="/builder">ساخت پلن</Link>
              <Link href="/history">سوابق سفر</Link>
              <Link href="/profile">پروفایل</Link>
            </nav>
          </div>

          <div className="footer-column">
            <strong>همراه سفر تو</strong>
            <p>کشف مقصدها، ساخت برنامه و ثبت روایت‌های شخصی.</p>
            <Link href="/explore">خواندن سفرنامه‌ها ←</Link>
          </div>
        </div>

        <div className="wrap footer-bottom">
          <span>ره‌نگار · هر راه، داستانی دارد.</span>
          <span>پروژه گردشگری و برنامه‌ریزی سفر</span>
        </div>
      </footer>
    </>
  );
}
