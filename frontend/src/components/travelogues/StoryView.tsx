'use client';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { fa, places, type Story } from '@/lib/data';
import { formatDate } from '@/lib/jalali';
import { Picture } from '@/components/ui';
import { Ico } from './icons';
import st from './StoryView.module.css';

/** عکس سفرنامه: data-url و آدرس مستقیم همان‌طور نمایش داده می‌شوند، شناسه‌های کاتالوگ با Picture. */
export function Photo({ src, alt = '', className = '', eager = false }: { src: string; alt?: string; className?: string; eager?: boolean }) {
  if (/^(data:|https?:|\/)/.test(src)) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className={className} src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} />;
  }
  return <Picture image={src} alt={alt} className={className} />;
}

type LightboxItem = { src: string; alt: string; caption?: string };

function Lightbox({ items, index, onClose, onMove }: { items: LightboxItem[]; index: number; onClose: () => void; onMove: (d: number) => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
      // جهت صفحه راست‌به‌چپ است: فلش راست = قبلی، فلش چپ = بعدی
      else if (e.key === 'ArrowRight') { e.stopPropagation(); onMove(-1); }
      else if (e.key === 'ArrowLeft') { e.stopPropagation(); onMove(1); }
    };
    window.addEventListener('keydown', onKey, true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey, true);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose, onMove]);
  const item = items[index];
  if (!item) return null;
  return (
    <div className={st.lightbox} role="dialog" aria-modal="true" aria-label="نمایش تصویر" onClick={onClose}>
      <button type="button" className={`${st.lbBtn} ${st.lbClose}`} aria-label="بستن" onClick={onClose}><Ico name="close" size={20} /></button>
      {items.length > 1 && (
        <>
          <button type="button" className={`${st.lbBtn} ${st.lbPrev}`} aria-label="تصویر قبلی" onClick={(e) => { e.stopPropagation(); onMove(-1); }}><Ico name="prev" size={22} /></button>
          <button type="button" className={`${st.lbBtn} ${st.lbNext}`} aria-label="تصویر بعدی" onClick={(e) => { e.stopPropagation(); onMove(1); }}><Ico name="next" size={22} /></button>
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
  /** تصویر پروفایل ناشر (در صورت وجود) */
  avatar?: string;
  /** اگر مقدار بدهیم، دکمهٔ «ویرایش سفرنامه» روی کاور نمایش داده می‌شود */
  editHref?: string;
  /** دکمه‌های ذخیره/پسندیدن و… که روی کاور قرار می‌گیرند */
  actions?: ReactNode;
  /** حالت پیش‌نمایش: لینک‌ها و دکمه‌های عملیاتی غیرفعال/پنهان می‌شوند */
  preview?: boolean;
};

export function StoryView({ story: s, avatar, editHref, actions, preview = false }: StoryViewProps) {
  const [open, setOpen] = useState<number | null>(null);
  const place = places.find((p) => p.id === s.place);
  const photos = useMemo(() => s.photos ?? [], [s.photos]);
  const journal = useMemo(() => s.journal ?? [], [s.journal]);

  // متن روزنوشت‌ها وقتی خودکار از خاطرات ساخته شده باشد، دوباره زیر سفرنامه تکرار نمی‌شود
  const generatedBody = journal.map((j) => `روز ${fa(j.day)} · ${j.title}\n${j.text}`).join('\n\n');
  const showBody = !journal.length || s.body.trim() !== generatedBody.trim();
  const paragraphs = s.body.split('\n').map((p) => p.trim()).filter(Boolean);
  const minutes = Math.max(1, Math.ceil(s.body.length / 650));
  const dateValue = s.publishedAt || s.createdAt;

  const { items, journalIndex } = useMemo(() => {
    const list: LightboxItem[] = photos.map((src, i) => ({ src, alt: `تصویر سفر ${fa(i + 1)}`, caption: 'آلبوم سفر' }));
    const map: Record<number, number> = {};
    journal.forEach((j, i) => {
      if (j.photo) { map[i] = list.length; list.push({ src: j.photo, alt: j.title, caption: `روز ${fa(j.day)} · ${j.title}` }); }
    });
    return { items: list, journalIndex: map };
  }, [photos, journal]);

  const close = useCallback(() => setOpen(null), []);
  const move = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + items.length) % items.length)), [items.length]);

  return (
    <>
      <div className={st.view}>
        <header className={st.hero}>
          <div className={st.heroImg}><Photo src={s.image} alt={s.title} eager /></div>
          <div className={st.heroShade} />
          {(actions || editHref) && (
            <div className={st.heroTools}>
              {editHref && <Link className={st.editBtn} href={editHref}><Ico name="pencil" size={18} />ویرایش سفرنامه</Link>}
              {actions && <div className={st.heroActions}>{actions}</div>}
            </div>
          )}
          <div className={st.heroBody}>
            <div className={st.tags}>
              <span className={st.tag}><Ico name="pin" size={15} />{s.city || 'شهر سفر'}</span>
              {place && <span className={st.tag}>{place.title}</span>}
            </div>
            <h1>{s.title || 'عنوان سفرنامه'}</h1>
            <ul className={st.meta}>
              <li><Ico name="clock" size={16} />{fa(minutes)} دقیقه مطالعه</li>
              {photos.length > 0 && <li><Ico name="image" size={16} />{fa(photos.length)} عکس</li>}
              {journal.length > 0 && <li><Ico name="book" size={16} />{fa(journal.length)} روز خاطره</li>}
            </ul>
          </div>
        </header>

        <section className={st.byline} aria-label="ناشر سفرنامه">
          <span className={st.avatar}>
            {avatar ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={avatar} alt="" /> : (s.author || '؟').slice(0, 1)}
          </span>
          <div className={st.who}>
            <small>ناشر سفرنامه</small>
            <strong>{s.author}</strong>
            <span><Ico name="calendar" size={14} />{dateValue ? `منتشر شده در ${formatDate(dateValue)}` : 'هنوز منتشر نشده'}</span>
          </div>
          {preview
            ? <span className={st.profileBtn} aria-disabled="true">مشاهده پروفایل<Ico name="arrow" size={16} /></span>
            : <Link className={st.profileBtn} href={'/people/' + encodeURIComponent(s.author)}>مشاهده پروفایل<Ico name="arrow" size={16} /></Link>}
        </section>

        {((showBody && (paragraphs.length > 0 || preview)) || place) && (
          <article className={st.article}>
            {showBody && (paragraphs.length > 0
              ? paragraphs.map((p, i) => <p key={i} className={i === 0 ? st.lead : undefined}>{p}</p>)
              : <p className={st.placeholder}>متن سفرنامه هنوز نوشته نشده است.</p>)}
            {place && (() => {
              const inner = (
                <>
                  <span className={st.placeIcon}><Ico name="pin" size={20} /></span>
                  <span className={st.placeText}><small>مکان این سفر</small><strong>{place.title}</strong></span>
                  {!preview && <Ico name="arrow" size={18} />}
                </>
              );
              return preview
                ? <div className={st.placeCard}>{inner}</div>
                : <Link className={st.placeCard} href={'/places/' + place.id}>{inner}</Link>;
            })()}
          </article>
        )}

        {photos.length > 0 && (
          <section className={st.block} aria-label="آلبوم سفر">
            <div className={st.blockHead}><h2>آلبوم سفر</h2><span className={st.count}>{fa(photos.length)} عکس</span></div>
            <div className={st.mosaic} data-count={Math.min(photos.length, 7)}>
              {photos.map((p, i) => (
                <button type="button" key={i} className={st.tile} onClick={() => setOpen(i)} aria-label={`بزرگ‌نمایی تصویر ${fa(i + 1)}`}>
                  <Photo src={p} alt={`تصویر سفر ${fa(i + 1)}`} />
                </button>
              ))}
            </div>
          </section>
        )}

        {journal.length > 0 && (
          <section className={st.block} aria-label="خاطرات روزبه‌روز">
            <div className={st.blockHead}><h2>خاطرات روزبه‌روز</h2><span className={st.count}>{fa(journal.length)} روز</span></div>
            <ol className={st.timeline}>
              {journal.map((j, i) => (
                <li className={st.day} key={i}>
                  <span className={st.dayBadge}><small>روز</small><b>{fa(j.day)}</b></span>
                  <div className={st.dayCard}>
                    {j.photo && (
                      <button type="button" className={st.dayPhoto} onClick={() => setOpen(journalIndex[i])} aria-label={`بزرگ‌نمایی عکس ${j.title}`}>
                        <Photo src={j.photo} alt={j.title} />
                        <span className={st.zoom}><Ico name="plus" size={16} /></span>
                      </button>
                    )}
                    <div className={st.dayBody}>
                      <h3>{j.title}</h3>
                      {j.text && <p>{j.text}</p>}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
      {open !== null && <Lightbox items={items} index={open} onClose={close} onMove={move} />}
    </>
  );
}
