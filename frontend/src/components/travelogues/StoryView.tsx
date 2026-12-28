"use client";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { fa, type Story } from "@/lib/data";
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
    return (
      <img
        className={className}
        src={src}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
      />
    );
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
      }
      // جهت صفحه راست‌به‌چپ است: فلش راست = قبلی، فلش چپ = بعدی
      else if (e.key === "ArrowRight") {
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
    <div
      className={st.lightbox}
      role="dialog"
      aria-modal="true"
      aria-label="نمایش تصویر"
      onClick={onClose}
    >
      <button
        type="button"
        className={`${st.lbBtn} ${st.lbClose}`}
        aria-label="بستن"
        onClick={onClose}
      >
        <Ico name="close" size={20} />
      </button>
      {items.length > 1 && (
        <>
          <button
            type="button"
            className={`${st.lbBtn} ${st.lbPrev}`}
            aria-label="تصویر قبلی"
            onClick={(e) => {
              e.stopPropagation();
              onMove(-1);
            }}
          >
            <Ico name="prev" size={22} />
          </button>
          <button
            type="button"
            className={`${st.lbBtn} ${st.lbNext}`}
            aria-label="تصویر بعدی"
            onClick={(e) => {
              e.stopPropagation();
              onMove(1);
            }}
          >
            <Ico name="next" size={22} />
          </button>
        </>
      )}
      <figure className={st.lbFigure} onClick={(e) => e.stopPropagation()}>
        <Photo className={st.lbImg} src={item.src} alt={item.alt} eager />
        <figcaption>
          {item.caption && <span>{item.caption}</span>}
          <small>
            {fa(index + 1)} از {fa(items.length)}
          </small>
        </figcaption>
      </figure>
    </div>
  );
}

/* ───────── نقشهٔ مسیر سفر (الهام‌گرفته از صفحهٔ «پلن در حال اجرا») ───────── */
type Day = NonNullable<Story["journal"]>[number];
const hasMemory = (j: Day) => !!(j.photo || j.text?.trim());

function mapLayout(n: number) {
  const W = 320;
  const zig = n <= 5;
  let H: number;
  let pts: { x: number; y: number }[];
  if (zig) {
    const step = 92;
    H = n * step + 56;
    pts = Array.from({ length: n }, (_, i) => ({
      x: i % 2 === 0 ? W * 0.7 : W * 0.3,
      y: 28 + step * (i + 0.5),
    }));
  } else {
    const per = 3,
      step = 104,
      rows = Math.ceil(n / per);
    H = rows * step + 48;
    pts = Array.from({ length: n }, (_, i) => {
      const r = Math.floor(i / per),
        c = i % per,
        col = r % 2 === 0 ? c : per - 1 - c;
      return {
        x: W * (0.18 + 0.32 * col),
        y: 24 + step * (r + 0.5) + (col % 2 ? 14 : -14),
      };
    });
  }
  let d = "";
  pts.forEach((b, i) => {
    if (i === 0) {
      d = `M${b.x} ${b.y}`;
      return;
    }
    const a = pts[i - 1],
      dx = b.x - a.x,
      dy = b.y - a.y;
    if (Math.abs(dx) < 1) {
      const o = (a.x > W / 2 ? 1 : -1) * 52;
      d += ` C${a.x + o} ${a.y} ${b.x + o} ${b.y} ${b.x} ${b.y}`;
    } else if (zig)
      d += ` C${a.x} ${a.y + dy / 2} ${b.x} ${b.y - dy / 2} ${b.x} ${b.y}`;
    else d += ` C${a.x + dx / 2} ${a.y} ${a.x + dx / 2} ${b.y} ${b.x} ${b.y}`;
  });
  return { W, H, pts, d };
}

function Tree({
  x,
  y,
  s = 1,
  tone = "#D9CDBD",
}: {
  x: number;
  y: number;
  s?: number;
  tone?: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={tone}>
      <rect x="-1.5" y="0" width="3" height="10" fill="#C8B9A6" />
      <path d="M0 -30 14 -8H-14Z" />
      <path d="M0 -18 17 4H-17Z" />
    </g>
  );
}

type DayNode = { day: number; title: string; has: boolean };

function JourneyMap({
  days,
  active,
  onPick,
}: {
  days: DayNode[];
  active: number;
  onPick: (i: number) => void;
}) {
  const { W, H, pts, d } = useMemo(() => mapLayout(days.length), [days.length]);
  const filled = days.filter((x) => x.has).length;
  const current = days[active] ?? days[0];
  return (
    <div className={st.mapCard}>
      <div className={st.mapInfo}>
        <small>مسیر سفر</small>
        <h2>سفر، روز به روز</h2>
        <p>
          روز {fa(active + 1)} از {fa(days.length)}
          {current?.title ? ` · ${current.title}` : ""}
        </p>
        <p>روی هر روز بزن تا به اولین خاطرهٔ همان روز بروی.</p>
        <div className={st.legend}>
          <span>
            <i className={st.lgOn} />
            دارای خاطره ({fa(filled)})
          </span>
          <span>
            <i className={st.lgOff} />
            بدون خاطره ({fa(days.length - filled)})
          </span>
        </div>
      </div>
      <div className={st.mapBox} style={{ aspectRatio: `${W} / ${H}` }}>
        <svg
          className={st.mapSvg}
          viewBox={`0 0 ${W} ${H}`}
          aria-hidden="true"
          preserveAspectRatio="xMidYMid meet"
        >
          {[0.2, 0.5, 0.8].map((k, i) => (
            <path
              key={i}
              d={`M-10 ${H * k} C${W * 0.25} ${H * k - 46} ${W * 0.5} ${H * k + 46} ${W + 10} ${H * k - 12}`}
              fill="none"
              stroke="#E6DED0"
              strokeWidth="54"
              strokeLinecap="round"
              opacity=".75"
            />
          ))}
          <Tree x={26} y={42} />
          <Tree x={50} y={36} s={0.85} tone="#C9CBD2" />
          <Tree x={W - 40} y={H * 0.5} s={0.9} />
          <Tree x={W - 18} y={H * 0.5 + 6} s={0.8} tone="#C9CBD2" />
          <Tree x={28} y={H - 30} s={0.9} />
          <path
            d={d}
            fill="none"
            stroke="#C8B9A6"
            strokeWidth="4.5"
            strokeDasharray="2 9"
            strokeLinecap="round"
          />
        </svg>
        {days.map((x, i) => (
          <button
            type="button"
            key={i}
            className={`${st.node} ${x.has ? st.nodeOn : ""} ${i === active ? st.nodeActive : ""}`}
            style={{
              left: `${(pts[i].x / W) * 100}%`,
              top: `${(pts[i].y / H) * 100}%`,
            }}
            onClick={() => onPick(i)}
            aria-label={`رفتن به روز ${fa(x.day)}${x.has ? "" : " (بدون خاطره)"}`}
            aria-current={i === active ? "true" : undefined}
          >
            <span className={st.nodeLabel}>روز {fa(x.day)}</span>
            <span className={st.nodeDot}>{fa(x.day)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export type StoryViewProps = {
  story: Story;
  /** تصویر پروفایل ناشر (در صورت وجود) */
  avatar?: string;
  /** اگر مقدار بدهیم، دکمهٔ «ویرایش سفرنامه» روی کاور نمایش داده می‌شود */
  editHref?: string;
  /** دکمه‌های ذخیره/پسندیدن و… که روی کاور قرار می‌گیرند */
  actions?: ReactNode;
  /** حالت پیش‌نمایش: لینک‌ها و دکمه‌های عملیاتی غیرفعال/پنهان می‌شوند */
  preview?: boolean;
};

export function StoryView({
  story: s,
  avatar,
  editHref,
  actions,
  preview = false,
}: StoryViewProps) {
  const [open, setOpen] = useState<number | null>(null);
  const [active, setActive] = useState(0);
  const [flash, setFlash] = useState<number | null>(null);
  const dayRefs = useRef<(HTMLElement | null)[]>([]);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const place = s.place && s.placeName ? { id: s.place, title: s.placeName } : undefined;
  const photos = useMemo(() => s.photos ?? [], [s.photos]);
  const journal = useMemo(() => s.journal ?? [], [s.journal]);

  // متن روزنوشت‌ها وقتی خودکار از خاطرات ساخته شده باشد، دوباره زیر سفرنامه تکرار نمی‌شود
  const generatedBody = journal
    .map((j) => `روز ${fa(j.day)} · ${j.title}\n${j.text}`)
    .join("\n\n");
  const showBody = !journal.length || s.body.trim() !== generatedBody.trim();
  const paragraphs = s.body
    .split("\n")
    .map((p) => p.trim())
    .filter(Boolean);
  const minutes = Math.max(1, Math.ceil(s.body.length / 650));
  const dateValue = s.publishedAt || s.createdAt;

  const { items, journalIndex } = useMemo(() => {
    const list: LightboxItem[] = photos.map((src, i) => ({
      src,
      alt: `تصویر سفر ${fa(i + 1)}`,
      caption: "آلبوم سفر",
    }));
    const map: Record<number, number> = {};
    journal.forEach((j, i) => {
      if (j.photo) {
        map[i] = list.length;
        list.push({
          src: j.photo,
          alt: j.title,
          caption: `روز ${fa(j.day)} · ${j.title}`,
        });
      }
    });
    return { items: list, journalIndex: map };
  }, [photos, journal]);

  // خاطره‌ها بر اساس روز گروه می‌شوند: هر روز فقط یک بار (یک دایره، یک عنوان)
  const groups = useMemo(() => {
    type G = {
      day: number;
      mem: { i: number; flip: boolean }[];
      empty: number[];
      title: string;
    };
    const list: G[] = [];
    const byDay = new Map<number, G>();
    let seq = 0;
    journal.forEach((j, i) => {
      let g = byDay.get(j.day);
      if (!g) {
        g = { day: j.day, mem: [], empty: [], title: "" };
        byDay.set(j.day, g);
        list.push(g);
      }
      if (hasMemory(j)) {
        g.mem.push({ i, flip: j.photo ? seq++ % 2 === 1 : false });
        if (!g.title) g.title = j.title;
      } else g.empty.push(i);
    });
    list.forEach((g) => {
      if (!g.title) g.title = journal[g.empty[0]]?.title ?? "";
    });
    return list;
  }, [journal]);
  const dayNodes = useMemo<DayNode[]>(
    () =>
      groups.map((g) => ({
        day: g.day,
        title: g.title,
        has: g.mem.length > 0,
      })),
    [groups],
  );

  const goToDay = useCallback((gi: number) => {
    const el = dayRefs.current[gi];
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    el.focus({ preventScroll: true });
    setActive(gi);
    setFlash(gi);
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(null), 1500);
  }, []);

  // هر روزی که در صفحه به آن رسیدیم، روی نقشه فعال می‌شود
  useEffect(() => {
    const els = dayRefs.current.filter(Boolean) as HTMLElement[];
    if (!els.length || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (list) => {
        const seen = list
          .filter((e) => e.isIntersecting)
          .sort(
            (a, b) => a.boundingClientRect.top - b.boundingClientRect.top,
          )[0];
        if (seen) setActive(Number((seen.target as HTMLElement).dataset.day));
      },
      { rootMargin: "-35% 0px -55% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [groups]);
  useEffect(
    () => () => {
      if (flashTimer.current) clearTimeout(flashTimer.current);
    },
    [],
  );

  const close = useCallback(() => setOpen(null), []);
  const move = useCallback(
    (d: number) =>
      setOpen((i) => (i === null ? i : (i + d + items.length) % items.length)),
    [items.length],
  );

  return (
    <>
      <div className={st.view}>
        <header className={st.hero}>
          <div className={st.heroImg}>
            <Photo src={s.image} alt={s.title} eager />
          </div>
          <div className={st.heroShade} />
          {(actions || editHref) && (
            <div className={st.heroTools}>
              {editHref && (
                <Link className={st.editBtn} href={editHref}>
                  <Ico name="pencil" size={18} />
                  ویرایش سفرنامه
                </Link>
              )}
              {actions && <div className={st.heroActions}>{actions}</div>}
            </div>
          )}
          <div className={st.heroBody}>
            <div className={st.tags}>
              <span className={st.tag}>
                <Ico name="pin" size={15} />
                {s.city || "شهر سفر"}
              </span>
              {place && <span className={st.tag}>{place.title}</span>}
            </div>
            <h1>{s.title || "عنوان سفرنامه"}</h1>
            <ul className={st.meta}>
              <li>
                <Ico name="clock" size={16} />
                {fa(minutes)} دقیقه مطالعه
              </li>
              {photos.length > 0 && (
                <li>
                  <Ico name="image" size={16} />
                  {fa(photos.length)} عکس
                </li>
              )}
              {journal.length > 0 && (
                <li>
                  <Ico name="book" size={16} />
                  {fa(journal.length)} روز خاطره
                </li>
              )}
            </ul>
          </div>
        </header>

        <section className={st.byline} aria-label="ناشر سفرنامه">
          <span className={st.avatar}>
            {avatar ? (
              /* eslint-disable-next-line @next/next/no-img-element */ <img
                src={avatar}
                alt=""
              />
            ) : (
              (s.author || "؟").slice(0, 1)
            )}
          </span>
          <div className={st.who}>
            <small>ناشر سفرنامه</small>
            <strong>{s.author}</strong>
            <span>
              <Ico name="calendar" size={14} />
              {dateValue
                ? `منتشر شده در ${formatDate(dateValue)}`
                : "هنوز منتشر نشده"}
            </span>
          </div>
          {preview ? (
            <span className={st.profileBtn} aria-disabled="true">
              مشاهده پروفایل
              <Ico name="arrow" size={16} />
            </span>
          ) : (
            <Link
              className={st.profileBtn}
              href={"/people/" + encodeURIComponent(s.authorUsername || s.author)}
            >
              مشاهده پروفایل
              <Ico name="arrow" size={16} />
            </Link>
          )}
        </section>

        {((showBody && (paragraphs.length > 0 || preview)) || place) && (
          <article className={st.article}>
            {showBody &&
              (paragraphs.length > 0 ? (
                paragraphs.map((p, i) => (
                  <p key={i} className={i === 0 ? st.lead : undefined}>
                    {p}
                  </p>
                ))
              ) : (
                <p className={st.placeholder}>
                  متن سفرنامه هنوز نوشته نشده است.
                </p>
              ))}
            {place &&
              (() => {
                const inner = (
                  <>
                    <span className={st.placeIcon}>
                      <Ico name="pin" size={20} />
                    </span>
                    <span className={st.placeText}>
                      <small>مکان این سفر</small>
                      <strong>{place.title}</strong>
                    </span>
                    {!preview && <Ico name="arrow" size={18} />}
                  </>
                );
                return preview ? (
                  <div className={st.placeCard}>{inner}</div>
                ) : (
                  <Link className={st.placeCard} href={"/places/" + place.id}>
                    {inner}
                  </Link>
                );
              })()}
          </article>
        )}

        {photos.length > 0 && (
          <section className={st.block} aria-label="آلبوم سفر">
            <div className={st.blockHead}>
              <h2>آلبوم سفر</h2>
              <span className={st.count}>{fa(photos.length)} عکس</span>
            </div>
            <div className={st.mosaic} data-count={Math.min(photos.length, 7)}>
              {photos.map((p, i) => (
                <button
                  type="button"
                  key={i}
                  className={st.tile}
                  onClick={() => setOpen(i)}
                  aria-label={`بزرگ‌نمایی تصویر ${fa(i + 1)}`}
                >
                  <Photo src={p} alt={`تصویر سفر ${fa(i + 1)}`} />
                </button>
              ))}
            </div>
          </section>
        )}

        {journal.length > 0 && (
          <section
            className={`${st.block} ${st.wide}`}
            aria-label="خاطرات روزبه‌روز"
          >
            <div className={st.blockHead}>
              <h2>خاطرات روزبه‌روز</h2>
              <span className={st.count}>{fa(groups.length)} روز</span>
            </div>
            {groups.length > 1 && (
              <JourneyMap
                days={dayNodes}
                active={Math.min(active, groups.length - 1)}
                onPick={goToDay}
              />
            )}
            <div className={st.days}>
              {groups.map((g, gi) => (
                <section
                  className={st.dayGroup}
                  key={gi}
                  aria-label={`روز ${fa(g.day)}`}
                >
                  <header className={st.dayHead}>
                    <span className={st.dayPill}>روز {fa(g.day)}</span>
                    <span className={st.dayLine} />
                    <small>{fa(g.mem.length + g.empty.length)} رویداد</small>
                  </header>
                  {g.mem.map((m, k) => {
                    const j = journal[m.i];
                    const text = j.text?.trim();
                    return (
                      <article
                        key={m.i}
                        ref={
                          k === 0
                            ? (el) => {
                                dayRefs.current[gi] = el;
                              }
                            : undefined
                        }
                        data-day={gi}
                        tabIndex={-1}
                        className={`${st.entry} ${j.photo ? (m.flip ? st.flip : "") : st.noPhoto} ${k === 0 && flash === gi ? st.flash : ""}`}
                      >
                        {j.photo && (
                          <button
                            type="button"
                            className={st.entryPhoto}
                            onClick={() => setOpen(journalIndex[m.i])}
                            aria-label={`بزرگ‌نمایی عکس ${j.title}`}
                          >
                            <Photo src={j.photo} alt={j.title} />
                            <span className={st.zoom}>
                              <Ico name="plus" size={14} />
                            </span>
                          </button>
                        )}
                        <div className={st.entryBody}>
                          <h3>{j.title}</h3>
                          {text && <p>{text}</p>}
                        </div>
                      </article>
                    );
                  })}
                  {g.empty.length > 0 && (
                    <div
                      className={`${st.empties} ${g.mem.length === 0 && flash === gi ? st.flash : ""}`}
                      ref={
                        g.mem.length === 0
                          ? (el) => {
                              dayRefs.current[gi] = el;
                            }
                          : undefined
                      }
                      data-day={gi}
                      tabIndex={-1}
                    >
                      <div className={st.emptiesHead}>
                        <span className={st.emptiesIcon}>
                          <Ico name="book" size={18} />
                        </span>
                        <div>
                          <strong>رویدادهای بدون خاطره</strong>
                          <small>
                            برای{" "}
                            {g.empty.length > 1 ? "این رویدادها" : "این رویداد"}{" "}
                            عکس یا متنی ثبت نشده است.
                          </small>
                        </div>
                      </div>
                      <ul className={st.chips}>
                        {g.empty.map((i) => (
                          <li key={i} className={st.chip}>
                            {journal[i].title}
                            {journal[i].placeId && !preview && (
                              <Link href={"/places/" + journal[i].placeId}> (صفحهٔ مکان)</Link>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </section>
              ))}
            </div>
          </section>
        )}
      </div>
      {open !== null && (
        <Lightbox items={items} index={open} onClose={close} onMove={move} />
      )}
    </>
  );
}
