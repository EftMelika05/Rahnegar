'use client';
import Link from 'next/link';
import {ArrowLeft, CalendarDays, MapPin} from 'lucide-react';
import {Like, Save} from '@/components/ui';
import {fa, type Story} from '@/lib/data';
import {formatDate} from '@/lib/jalali';
import {authorProfileHref} from '@/lib/utils';
import {Photo} from './StoryView';
import s from './StoryPost.module.css';

/** کارت سفرنامه در اکسپلور و صفحهٔ اصلی */
export function StoryPost({story}: {story: Story}) {
  const own = /^(data:|https?:)/.test(story.image) ? story.image : '';
  const photo = own || story.photos?.[0] || story.journal?.find((j) => j.photo)?.photo || story.image;
  const href = '/travelogues/' + story.id;
  // همان «طول سفر» صفحهٔ سفرنامه: بازهٔ تاریخ یا آخرین روزِ خاطره‌ها
  const span = story.startDate && story.endDate ? Math.round((Date.parse(story.endDate) - Date.parse(story.startDate)) / 86_400_000) + 1 : 0;
  const days = new Set([...(story.journal || []).map((j) => j.day), ...Array.from({length: Math.min(span, 60)}, (_, i) => i + 1)]).size;
  const places = new Set((story.journal || []).map((j) => j.placeId).filter(Boolean)).size;
  const text = story.summary || story.body || story.journal?.find((j) => j.text)?.text || '';
  return (
    <article className={s.post}>
      <div className={s.media}>
        <Link href={href} aria-label={story.title} className={s.photo}><Photo src={photo} alt={story.title} /></Link>
        <span className={s.city}><MapPin size={14} />{story.city}</span>
        <span className={s.save}><Save id={'story:' + story.id} /></span>
        {days > 0 && <span className={s.stamp}><strong>{fa(days)}</strong>روز</span>}
      </div>
      <div className={s.body}>
        <Link href={href}><h3>{story.title}</h3></Link>
        {text && <p>{text}</p>}
        <div className={s.meta}>
          <span><CalendarDays size={14} />{formatDate(story.publishedAt || story.createdAt)}</span>
          {places > 0 && <span><MapPin size={14} />{fa(places)} مکان</span>}
        </div>
        <div className={s.foot}>
          <Link href={authorProfileHref(story.authorUsername || story.author)} className={s.author}>
            <span>{story.author.slice(0, 1)}</span>{story.author}
          </Link>
          <Like story={story} />
          <Link href={href} className={s.more}>ادامه روایت <ArrowLeft size={16} /></Link>
        </div>
      </div>
    </article>
  );
}
