"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { brand } from "@/lib/data";
import { useStore } from "@/lib/state";
import { usePathname, useRouter } from "next/navigation";
import { Icon, Action } from "../ui/Primitives";
import { LogOut, Plane } from "lucide-react";
import styles from "./Shell.module.css";
import {BackendBoundary} from "./BackendBoundary";

const links = [
  ["/", "خانه"],
  ["/places", "مکان‌ها"],
  ["/plans", "پلن‌کارت‌ها"],
  ["/explore", "اکسپلور"],
];

export function Shell({ children }: { children: ReactNode }) {
  const section = usePathname().split("/")[1] || "home";
  const [menu, open] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const { data, logout } = useStore();
  const router = useRouter();
  const profileRef = useRef<HTMLDivElement>(null);
  useEffect(()=>{function close(e:PointerEvent){if(profileRef.current&&!profileRef.current.contains(e.target as Node))setProfileOpen(false)}document.addEventListener('pointerdown',close);return()=>document.removeEventListener('pointerdown',close)},[]);

  return (
    <>
      <a href="#main" className="skip">
        رفتن به محتوا
      </a>

      <header className={`top ${styles.header}`}>
        <div className={styles.route} aria-hidden="true">
          <svg className={styles.hills} viewBox="0 0 1200 34" preserveAspectRatio="none">
            <path fill="#e6ded0" d="M0 34V24L110 8l90 16 95-20 135 26 140-18 120 14 110-24 130 26 140-18 130 12v8Z" />
            <path fill="#c8b9a6" opacity=".55" d="M0 34v-5l160-13 130 14 150-17 160 18 170-15 160 15 140-16 130 12v7Z" />
          </svg>
          <span className={styles.trail} />
          <span className={styles.plane}><Plane size={22} /></span>
        </div>
        <div className="wrap top-inner">
          <Link className="brand" href="/" aria-label="ره‌نگار">
            <img className={styles.brandMark} src="/rahnegar-mark.svg" alt="" width={44} height={44} />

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
              <div ref={profileRef} className={styles.profileMenu} onKeyDown={e=>{if(e.key==='Escape')setProfileOpen(false)}}>
                <button type="button" className="button secondary" aria-expanded={profileOpen} aria-controls="account-menu" onClick={() => setProfileOpen(v => !v)}>
                  <Icon name="user-round" />
                  پروفایل
                  <Icon name="chevron-down" />
                </button>

                <nav
                  id="account-menu"
                  className={`${styles.profileDropdown} ${profileOpen ? styles.dropdownOpen : ""}`}
                  onKeyDown={e => { if (e.key === "Escape") setProfileOpen(false); }}
                  aria-label="منوی پروفایل"
                >
                  <Link href="/profile?tab=account" onClick={() => setProfileOpen(false)}>
                    <Icon name="user-round" />
                    اطلاعات حساب
                  </Link>

                  <Link href="/profile?tab=saved" onClick={() => setProfileOpen(false)}>
                    <Icon name="bookmark" />
                    ذخیره‌ها
                  </Link>

                  <Link href="/profile?tab=plans" onClick={() => setProfileOpen(false)}>
                    <Icon name="map" />
                    پلن‌کارت‌های من
                  </Link>

                  <Link href="/profile?tab=stories" onClick={() => setProfileOpen(false)}>
                    <Icon name="notebook-pen" />
                    سفرنامه‌های من
                  </Link>
                  <Link href="/history" onClick={()=>setProfileOpen(false)}><Icon name="history"/> سوابق سفر</Link>
                  {data.active&&<Link href="/active-trip" onClick={()=>setProfileOpen(false)}><Icon name="compass"/> ادامه سفر جاری</Link>}
                  <button type="button" className={styles.logoutButton} onClick={()=>{setProfileOpen(false);open(false);if(logout())router.replace('/auth?mode=login');}}><LogOut size={18}/> خروج از حساب کاربری</button>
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

      <main id="main"><BackendBoundary>{children}</BackendBoundary></main>

      <footer className={styles.footer}>
        <div className={`wrap ${styles.footerContent}`}>
          <section className={styles.footerBrand} aria-label="درباره ره‌نگار">
            <Link
              className={`brand ${styles.footerLogo}`}
              href="/"
              aria-label="ره‌نگار"
            >
              <img className={styles.brandMark} src="/rahnegar-mark.svg" alt="" width={44} height={44} />

              <div className={styles.brandWordmark}>
                <div className={styles.brandPersian}>{brand}</div>
                <div className={styles.brandEnglish}>rahnegar</div>
              </div>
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
