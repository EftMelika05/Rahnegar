"use client";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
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

/* ───────── تزئینات نقشه (هم‌سبک نقشهٔ «پلن در حال اجرا») ───────── */
type Entry = NonNullable<Story["journal"]>[number];
type DayGroup = { day: number; entries: { entry: Entry; index: number }[] };

function Tree({ x, y, tone = "#c8b9a6" }: { x: number; y: number; tone?: string }) {
  return (
    <g opacity=".75">
      <path d={`M${x} ${y - 15} l-9 13 h5 l-7 10 h22 l-7 -10 h5Z`} fill={tone} />
      <path d={`M${x} ${y + 8}v6`} stroke="#81705d" strokeWidth="2" />
    </g>
  );
}

/** نوار تپه و کوه بین روزها */
function Landscape() {
  return (
    <svg className={st.landscape} viewBox="0 0 600 60" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path d="M-20 52 Q110 6 240 44 T500 36 T640 40" fill="none" stroke="#e6ded0" strokeWidth="18" />
      <path d="M70 52 l26 -36 24 36 16 -22 20 22Z" fill="#c8b9a6" opacity=".55" />
      <path d="M430 54 l22 -30 20 30 14 -18 16 18Z" fill="#c8b9a6" opacity=".45" />
      <Tree x={196} y={40} />
      <Tree x={217} y={44} tone="#9fa3ad" />
      <Tree x={372} y={40} tone="#9fa3ad" />
      <Tree x={540} y={42} />
    </svg>
  );
}

/** تاریخ روز n سفر از روی تاریخ شروع */
function dayDate(start: string | null | undefined, day: number) {
  if (!start) return "";
  const date = new Date(start + "T12:00:00");
  date.setDate(date.getDate() + day - 1);
  return formatDate(date.toISOString());
}

export type StoryViewProps = {
  story: Story;
  /** تصویر پروفایل نویسنده (در صورت وجود) */
  avatar?: string;
  /** اگر مقدار بدهیم، دکمهٔ «ویرایش سفرنامه» روی کاور نمایش داده می‌شود */
  editHref?: string;
  /** دکمه‌های ذخیره/پسندیدن و… که روی کاور قرار می‌گیرند */
  actions?: ReactNode;
  /** حالت پیش‌نمایش: لینک‌ها غیرفعال می‌شوند */
  preview?: boolean;
};

export function StoryView({ story: s, avatar, editHref, actions, preview = false }: StoryViewProps) {
  const [open, setOpen] = useState<number | null>(null);
  const photos = useMemo(() => s.photos ?? [], [s.photos]);
  const journal = useMemo(() => s.journal ?? [], [s.journal]);

  // همهٔ روزهای سفر؛ روزهای بدون خاطره هم روی مسیر دیده می‌شوند
  const groups = useMemo<DayGroup[]>(() => {
    const fromDates = s.startDate && s.endDate
      ? Math.round((Date.parse(s.endDate) - Date.parse(s.startDate)) / 86_400_000) + 1
      : 0;
    const days = new Set(journal.map((j) => j.day));
    for (let d = 1; d <= Math.min(fromDates, 60); d++) days.add(d);
    return [...days].sort((a, b) => a - b).map((day) => ({
      day,
      entries: journal.map((entry, index) => ({ entry, index })).filter((x) => x.entry.day === day),
    }));
  }, [journal, s.startDate, s.endDate]);

  const visited = useMemo(() => {
    const map = new Map<string, { name: string; days: number[] }>();
    journal.forEach((j) => {
      if (!j.placeId) return;
      const item = map.get(j.placeId) ?? { name: j.placeName || j.title, days: [] };
      if (!item.days.includes(j.day)) item.days.push(j.day);
      map.set(j.placeId, item);
    });
    return [...map.entries()];
  }, [journal]);

  // متنی که خودکار از خاطرات ساخته شده باشد دوباره تکرار نمی‌شود
  const generatedBody = journal.map((j) => `روز ${fa(j.day)} · ${j.title}\n${j.text}`).join("\n\n");
  const paragraphs = s.body.trim() === generatedBody.trim() ? [] : s.body.split("\n").map((p) => p.trim()).filter(Boolean);
  const length = paragraphs.join(" ").length + journal.reduce((n, j) => n + j.text.length, 0);
  const minutes = Math.max(1, Math.ceil(length / 650));
  const tripDates = s.startDate
    ? s.endDate && s.endDate !== s.startDate
      ? `${dayDate(s.startDate, 1)} تا ${dayDate(s.endDate, 1)}`
      : dayDate(s.startDate, 1)
    : "";
  const published = s.status === "published" && s.publishedAt;

  const { items, journalIndex } = useMemo(() => {
    const list: LightboxItem[] = photos.map((src, i) => ({ src, alt: `عکس آلبوم ${fa(i + 1)}`, caption: "آلبوم سفر" }));
    const map: Record<number, number> = {};
    journal.forEach((j, i) => {
      if (j.photo) {
        map[i] = list.length;
        list.push({ src: j.photo, alt: j.title, caption: `روز ${fa(j.day)} · ${j.title}` });
      }
    });
    return { items: list, journalIndex: map };
  }, [photos, journal]);

  const close = useCallback(() => setOpen(null), []);
  const move = useCallback(
    (d: number) => setOpen((i) => (i === null ? i : (i + d + items.length) % items.length)),
    [items.length],
  );

  const facts = [
    { label: "مقصد", value: s.city },
    { label: "تاریخ سفر", value: tripDates },
    { label: "طول سفر", value: groups.length ? `${fa(groups.length)} روز` : "" },
    { label: "مکان‌ها", value: visited.length ? fa(visited.length) : "" },
    { label: "عکس‌ها", value: items.length ? fa(items.length) : "" },
  ].filter((f) => f.value);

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
            <span className={st.tag}>
              <Ico name="pin" size={15} />
              {s.city || "شهر سفر"}
            </span>
            <h1>{s.title || "عنوان سفرنامه"}</h1>
            <p>
              {tripDates && <span><Ico name="calendar" size={15} /> {tripDates}</span>}
              <span><Ico name="clock" size={15} /> {fa(minutes)} دقیقه مطالعه</span>
            </p>
          </div>
        </header>

        <section className={st.passport} aria-label="خلاصهٔ سفر">
          <div className={st.author}>
            <span className={st.avatar}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {avatar ? <img src={avatar} alt="" /> : (s.author || "؟").slice(0, 1)}
            </span>
            <div>
              <small>نویسنده</small>
              {preview ? (
                <strong>{s.author}</strong>
              ) : (
                <Link href={"/people/" + encodeURIComponent(s.authorUsername || s.author)}><strong>{s.author}</strong></Link>
              )}
              <small>{published ? `انتشار: ${formatDate(s.publishedAt!)}` : "پیش‌نویس خصوصی"}</small>
            </div>
          </div>
          <dl className={st.facts}>
            {facts.map((f) => (
              <div key={f.label}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {paragraphs.length > 0 && (
          <article className={st.intro}>
            <span className={st.tape} aria-hidden="true" />
            <h2>دربارهٔ این سفر</h2>
            {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
          </article>
        )}

        {groups.map((g) => (
          <section
            className={st.day}
            key={g.day}
            aria-label={`روز ${fa(g.day)}`}
          >
            <Landscape />
            <header className={st.dayHead}>
              <span className={st.stamp}><small>روز</small>{fa(g.day)}</span>
              <div>
                <h2>{g.entries.length ? g.entries.map((e) => e.entry.placeName || e.entry.title).filter((v, i, a) => v && a.indexOf(v) === i).join(" ← ") : "روزی بدون خاطرهٔ ثبت‌شده"}</h2>
                {s.startDate && <small>{dayDate(s.startDate, g.day)}</small>}
              </div>
            </header>
            <div className={st.trail}>
              {g.entries.map(({ entry: j, index }, k) => {
                const text = j.text?.trim();
                // چیدمان‌ها به‌نوبت عوض می‌شوند: عکس راست، عکس چپ، عکس تمام‌عرض
                const layout = j.photo && text ? [st.right, st.left, st.wide][index % 3] : st.solo;
                return (
                  <article className={`${st.entry} ${layout}`} key={index}>
                    <span className={st.dot} aria-hidden="true">{fa(k + 1)}</span>
                    {j.photo && (
                      <button type="button" className={st.polaroid} onClick={() => setOpen(journalIndex[index])} aria-label={`بزرگ‌نمایی عکس ${j.title}`}>
                        <span className={st.tape} aria-hidden="true" />
                        <Photo src={j.photo} alt={j.title} />
                        <span className={st.caption}>{j.placeName || j.title}</span>
                      </button>
                    )}
                    <div className={text ? st.note : st.ticket}>
                      <h3>{j.title}</h3>
                      {text && <p>{text}</p>}
                      {j.placeId &&
                        (preview ? (
                          <span className={st.placeLink}><Ico name="pin" size={14} /> {j.placeName}</span>
                        ) : (
                          <Link className={st.placeLink} href={"/places/" + j.placeId}><Ico name="pin" size={14} /> {j.placeName}</Link>
                        ))}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}

        {photos.length > 0 && (
          <section className={st.block} aria-label="آلبوم سفر">
            <h2>آلبوم سفر <small>{fa(photos.length)} عکس</small></h2>
            <div className={st.album}>
              {photos.map((p, i) => (
                <button type="button" key={i} className={st.polaroid} onClick={() => setOpen(i)} aria-label={`بزرگ‌نمایی تصویر ${fa(i + 1)}`}>
                  <span className={st.tape} aria-hidden="true" />
                  <Photo src={p} alt={`عکس آلبوم ${fa(i + 1)}`} />
                </button>
              ))}
            </div>
          </section>
        )}

        {visited.length > 0 && (
          <section className={st.block} aria-label="مکان‌های دیده‌شده">
            <h2>مکان‌های دیده‌شده <small>{fa(visited.length)} مکان</small></h2>
            <div className={st.places}>
              {visited.map(([id, place]) => {
                const inner = (
                  <>
                    <Ico name="pin" size={20} />
                    <span><strong>{place.name}</strong><small>روز {place.days.map((d) => fa(d)).join("، ")}</small></span>
                  </>
                );
                return preview ? (
                  <div key={id}>{inner}</div>
                ) : (
                  <Link key={id} href={"/places/" + id}>{inner}</Link>
                );
              })}
            </div>
          </section>
        )}

        {!paragraphs.length && !journal.length && !photos.length && (
          <p className={st.empty}>هنوز متنی برای این سفرنامه نوشته نشده است.</p>
        )}
      </div>
      {open !== null && <Lightbox items={items} index={open} onClose={close} onMove={move} />}
    </>
  );
}
