"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { fa, places, type Story } from "@/lib/data";
import { formatDate } from "@/lib/jalali";
import { Picture } from "@/components/ui";
import { Ico } from "./icons";
import st from "./StoryView.module.css";

/** عکس سفرنامه: data-url و آدرس مستقیم همان‌طور نمایش داده می‌شوند، شناسه‌های کاتالوگ با Picture. */
export function Photo({
  src,
  alt = "",
  className = "",
  eager = false,
}: {
  src: string;
  alt?: string;
  className?: string;
  eager?: boolean;
}) {
  if (/^(data:|https?:|\/)/.test(src)) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className={className} src={src} alt={alt} loading={eager ? "eager" : "lazy"} />;
  }
  return <Picture image={src} alt={alt} className={className} />;
}

type LightboxItem = { src: string; alt: string; caption?: string };

function Lightbox({
  items,
  index,
  onClose,
  onMove,
}: {
  items: LightboxItem[];
  index: number;
  onClose: () => void;
  onMove: (d: number) => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      } else if (e.key === "ArrowRight") {
        e.stopPropagation();
        onMove(-1);
      } else if (e.key === "ArrowLeft") {
        e.stopPropagation();
        onMove(1);
      }
    };
    window.addEventListener("keydown", onKey, true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose, onMove]);

  const item = items[index];
  if (!item) return null;

  return (
    <div className={st.lightbox} role="dialog" aria-modal="true" aria-label="نمایش تصویر" onClick={onClose}>
      <button type="button" className={`${st.lbBtn} ${st.lbClose}`} aria-label="بستن" onClick={onClose}>
        <Ico name="close" size={20} />
      </button>
      {items.length > 1 && (
        <>
          <button type="button" className={`${st.lbBtn} ${st.lbPrev}`} aria-label="تصویر قبلی" onClick={(e) => { e.stopPropagation(); onMove(-1); }}>
            <Ico name="prev" size={22} />
          </button>
          <button type="button" className={`${st.lbBtn} ${st.lbNext}`} aria-label="تصویر بعدی" onClick={(e) => { e.stopPropagation(); onMove(1); }}>
            <Ico name="next" size={22} />
          </button>
        </>
      )}
      <figure className={st.lbFigure} onClick={(e) => e.stopPropagation()}>
        <Photo className={st.lbImg} src={item.src} alt={item.alt} eager />
        <figcaption>
          {item.caption && <span>{item.caption}</span>}
          <small>{fa(index + 1)} از {fa(items.length)}</small>
        </figcaption>
      </figure>
    </div>
  );
}

export type StoryViewProps = {
  story: Story;
  avatar?: string;
  editHref?: string;
  actions?: ReactNode;
  preview?: boolean;
};

export function StoryView({ story: s, avatar, editHref, actions, preview = false }: StoryViewProps) {
  const [open, setOpen] = useState<number | null>(null);
  const [flash, setFlash] = useState<number | null>(null);
  const [activeDay, setActiveDay] = useState<number | null>(null);
  const dayRefs = useMemo(() => new Map<number, HTMLElement>(), []);
  const place = places.find((p) => p.id === s.place);
  const photos = useMemo(() => s.photos ?? [], [s.photos]);
  const journal = useMemo(() => s.journal ?? [], [s.journal]);
  const dateValue = s.publishedAt || s.createdAt;
  const days = useMemo(() => [...new Set(journal.map((item) => item.day))], [journal]);
  const routeName = s.trip?.trim() || s.city || place?.title || "مسیر سفر";
  const eventCount = journal.length;

  const { items, journalIndex } = useMemo(() => {
    const list: LightboxItem[] = photos.map((src, i) => ({
      src,
      alt: `تصویر سفر ${fa(i + 1)}`,
      caption: "آلبوم سفر",
    }));
    const map: Record<number, number> = {};
    journal.forEach((item, i) => {
      if (item.photo) {
        map[i] = list.length;
        list.push({ src: item.photo, alt: item.title, caption: `روز ${fa(item.day)} · ${item.title}` });
      }
    });
    return { items: list, journalIndex: map };
  }, [photos, journal]);

  const stops = useMemo(
    () => journal.map((item, index) => ({ ...item, index })),
    [journal],
  );

  const goToDay = useCallback((day: number) => {
    const target = journal.find((item) => item.day === day);
    if (!target) return;
    const el = dayRefs.get(target.day);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setActiveDay(day);
    setFlash(day);
    window.setTimeout(() => setFlash((current) => current === day ? null : current), 1500);
  }, [dayRefs, journal]);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const elements = [...dayRefs.values()];
    if (!elements.length) return;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (visible) setActiveDay(Number((visible.target as HTMLElement).dataset.day));
    }, { rootMargin: "-35% 0px -55% 0px" });
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [dayRefs, stops]);

  const close = useCallback(() => setOpen(null), []);
  const move = useCallback(
    (direction: number) => setOpen((current) => current === null ? current : (current + direction + items.length) % items.length),
    [items.length],
  );

  return (
    <>
      <div className={st.view}>
        <header className={st.topbar}>
          <div className={st.brand}>
            <span className={st.brandMark}>ر</span>
            <span>ره‌نگار</span>
          </div>
          <div className={st.topActions}>
            {editHref && (
              <Link className={st.editBtn} href={editHref}>
                <Ico name="pencil" size={16} />
                ویرایش سفرنامه
              </Link>
            )}
            {actions && <div className={st.actions}>{actions}</div>}
          </div>
        </header>

        <section className={st.intro}>
          <span className={st.eyebrow}>دفتر خاطرات سفر</span>
          <h1>{s.title || "عنوان سفرنامه"}</h1>
          <p>{s.summary?.trim() || "هر ایستگاه، یک مکان و یک خاطره‌ی ماندگار"}</p>
          <div className={st.stats}>
            <div>
              <strong>{fa(eventCount)}</strong>
              <span>ایستگاه ثبت‌شده</span>
            </div>
            <i />
            <div>
              <strong>{fa(days.length)}</strong>
              <span>روز ماجراجویی</span>
            </div>
            <i />
            <div className={st.routeStat}>
              <strong>{routeName}</strong>
              <span>مسیر سفر</span>
            </div>
          </div>
        </section>

        <section className={st.byline} aria-label="ناشر سفرنامه">
          <span className={st.avatar}>
            {avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatar} alt="" />
            ) : (s.author || "؟").slice(0, 1)}
          </span>
          <div className={st.who}>
            <small>دفتر خاطرات ثبت‌شده توسط</small>
            <strong>{s.author}</strong>
            <span>{dateValue ? `منتشر شده در ${formatDate(dateValue)}` : "هنوز منتشر نشده"}</span>
          </div>
          {preview ? (
            <span className={st.profileBtn} aria-disabled="true">مشاهده پروفایل</span>
          ) : (
            <Link className={st.profileBtn} href={"/people/" + encodeURIComponent(s.author)}>مشاهده پروفایل</Link>
          )}
        </section>

        {journal.length > 0 ? (
          <section className={st.journey} aria-label="مسیر خاطرات سفر">
            <div className={`${st.landscape} ${st.l1}`} />
            <div className={`${st.landscape} ${st.l2}`} />
            <div className={`${st.landscape} ${st.l3}`} />
            <svg className={st.routeLine} viewBox={`0 0 1000 ${Math.max(500, stops.length * 330 + 160)}`} preserveAspectRatio="none" aria-hidden="true">
              <path
                d={`M500 20 ${stops.map((_, i) => `C${i % 2 === 0 ? 760 : 240} ${120 + i * 330}, ${i % 2 === 0 ? 760 : 240} ${160 + i * 330}, 500 ${210 + i * 330}`).join(" ")}`}
              />
            </svg>
            <div className={st.journeyHeading}>
              <span className={st.eyebrow}>مسیر خاطرات سفر</span>
              <h2>قدم‌به‌قدم در سفر</h2>
              <p>هر ایستگاه، بخشی از خاطرات این مسیر است.</p>
              {days.length > 1 && (
                <nav className={st.dayNav} aria-label="رفتن به روز سفر">
                  {days.map((day) => (
                    <button key={day} type="button" className={activeDay === day ? st.dayNavActive : ""} onClick={() => goToDay(day)}>
                      روز {fa(day)}
                    </button>
                  ))}
                </nav>
              )}
            </div>

            <div className={st.stops}>
              {stops.map((stop, i) => (
                <article
                  key={`${stop.day}-${stop.index}`}
                  className={`${st.stop} ${i % 2 === 1 ? st.stopReverse : ""} ${flash === stop.day ? st.flash : ""}`}
                  data-day={stop.day}
                  ref={(el) => {
                    if (el && !dayRefs.has(stop.day)) dayRefs.set(stop.day, el);
                    else if (!el) dayRefs.delete(stop.day);
                  }}
                >
                  <span className={st.pin} aria-label={`ایستگاه ${fa(i + 1)}`}>{fa(i + 1)}</span>
                  <div className={st.memoryCard}>
                    {stop.photo && (
                      <button type="button" className={st.photo} onClick={() => setOpen(journalIndex[stop.index])} aria-label={`بزرگ‌نمایی تصویر ${stop.title}`}>
                        <Photo src={stop.photo} alt={stop.title} />
                        <span className={st.photoLabel}>تصویر خاطره</span>
                      </button>
                    )}
                    <div className={st.memoryCopy}>
                      <span className={st.day}>روز {fa(stop.day)} سفر</span>
                      <h3>{stop.title}</h3>
                      <span className={st.place}>{s.city || place?.region || ""}</span>
                      {stop.text?.trim() && <p>{stop.text}</p>}
                      <div className={st.memoryFoot}>
                        <span>✦ خاطره‌ی ثبت‌شده</span>
                        <span>ایستگاه {fa(i + 1)}</span>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            <div className={st.finish}><span>✧</span><b>پایان مسیر، آغاز خاطره‌ای تازه</b><span>✧</span></div>
          </section>
        ) : (
          <section className={st.emptyJourney}>
            <Ico name="book" size={24} />
            <h2>هنوز خاطره‌ای ثبت نشده است</h2>
            <p>خاطرات روزانه‌ی این سفرنامه پس از ثبت در این بخش نمایش داده می‌شوند.</p>
          </section>
        )}

        {photos.length > 0 && (
          <section className={st.album} aria-label="آلبوم سفر">
            <div className={st.sectionHead}>
              <h2>آلبوم سفر</h2>
              <span>{fa(photos.length)} عکس</span>
            </div>
            <div className={st.mosaic} data-count={Math.min(photos.length, 7)}>
              {photos.map((photo, i) => (
                <button type="button" key={i} className={st.tile} onClick={() => setOpen(i)} aria-label={`بزرگ‌نمایی تصویر ${fa(i + 1)}`}>
                  <Photo src={photo} alt={`تصویر سفر ${fa(i + 1)}`} />
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
      {open !== null && <Lightbox items={items} index={open} onClose={close} onMove={move} />}
    </>
  );
}
