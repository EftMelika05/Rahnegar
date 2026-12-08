'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Car,
  Compass,
  MapPin,
  Mountain,
  Footprints,
  Star,
  X,
  Maximize2,
} from 'lucide-react';
import { fa, places, plans } from '@/lib/data';
import type { PlaceWithApiData } from '@/lib/places-api';
import { Comments, Picture, Save, Section, PlanCard } from '@/components/ui';
import { publicPlans } from '@/lib/planner';
import { useStore } from '@/lib/state';
import s from './PlaceDetail.module.css';

function FacilityIcon({ name }: { name: string }) {
  const Icon = name.includes('پارکینگ')
    ? Car
    : name.includes('عکاسی')
      ? Camera
      : name.includes('پیاده') || name.includes('مسیر')
        ? Footprints
        : name.includes('چشم‌انداز')
          ? Mountain
          : Compass;

  return <Icon size={22} strokeWidth={1.6} />;
}

export function PlaceDetail({ place: p }: { place: PlaceWithApiData }) {
  const [zoom, setZoom] = useState(false);
  const [activePhoto, setActivePhoto] = useState(0);
  const { data } = useStore();

  const bbox = [p.lon - 0.025, p.lat - 0.015, p.lon + 0.025, p.lat + 0.015].join(',');

  const seedGallery: Record<string, string[]> = {
    masal: ['masal', 'forest', 'hero'],
    uraman: ['uraman', 'masal', 'catalog-culture'],
    eram: ['eram', 'nasir', 'catalog-culture'],
    forest: ['forest', 'masal', 'hero'],
    desert: ['desert', 'hero', 'catalog-nature'],
    nasir: ['nasir', 'eram', 'catalog-culture'],
    hafez: ['eram', 'nasir', 'hero'],
    vakil: ['nasir', 'eram', 'catalog-culture'],
    delgosha: ['eram', 'masal', 'hero'],
    persepolis: ['commons-persepolis', 'catalog-culture', 'hero'],
    'yazd-old': ['desert', 'hero', 'catalog-culture'],
  };

  const databasePhotos = p.images || [];
  const userPhotos = [
    ...data.published
      .filter((item) => item.status === 'published' && item.place === p.id)
      .flatMap((item) => [
        ...(item.photos || []),
        ...(item.journal || [])
          .map((journalItem) => journalItem.photo)
          .filter((photo): photo is string => Boolean(photo)),
      ]),
    ...databasePhotos,
  ].filter((photo, index, all) => all.indexOf(photo) === index);

  const placePhotos = [
    ...userPhotos,
    ...(seedGallery[p.id] || [p.image]).filter(
      (photo) => photo !== p.image || !userPhotos.includes(photo)
    ),
  ].filter((photo, index, all) => all.indexOf(photo) === index);

  const active = placePhotos[Math.min(activePhoto, Math.max(0, placePhotos.length - 1))] || p.image;

  function movePhoto(direction: number) {
    setActivePhoto((index) => (index + direction + placePhotos.length) % Math.max(1, placePhotos.length));
  }

  const related = [
    ...plans,
    ...publicPlans(data.published.filter((item) => item.status === 'published')),
  ].filter(
    (item, index, all) =>
      all.findIndex((candidate) => candidate.id === item.id) === index &&
      item.activities.some((activity) => activity.place === p.id)
  );

  const mapUrl = p.approximateLocation
    ? `https://www.openstreetmap.org/search?query=${encodeURIComponent(`${p.title}، ${p.city}، ایران`)}`
    : `https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lon}#map=14/${p.lat}/${p.lon}`;

  const themes = p.themes || [];
  const reviewCount = p.reviewCount ?? p.reviews?.length ?? 0;
  const ratingCount = p.ratingCount ?? 0;

  return (
    <div className={`wrap page ${s.root}`}>
      <Link className={s.back} href="/places">
        <ArrowLeft size={17} /> بازگشت به مکان‌ها
      </Link>

      <section className={s.hero}>
        <Picture
          image={p.image}
          alt={p.approximateLocation ? 'تصویر گرافیکی دسته‌بندی' : `تصویر ${p.title}`}
        />
        <div className={s.heroBody}>
          <span>{p.kind} · {p.region}</span>
          <h1>{p.title}</h1>
          <p><MapPin size={17} />{p.address}</p>
        </div>
        <div className={s.heroActions}>
          <Save id={`place:${p.id}`} />
          <button type="button" aria-label="بزرگ‌نمایی تصویر" onClick={() => setZoom(true)}>
            <Maximize2 size={20} />
          </button>
        </div>
      </section>

      {zoom && (
        <dialog
          open
          className={`lightbox ${s.photoLightbox}`}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setZoom(false);
            if (event.key === 'ArrowLeft') movePhoto(1);
            if (event.key === 'ArrowRight') movePhoto(-1);
          }}
        >
          <button autoFocus className="button secondary" onClick={() => setZoom(false)}>
            <X size={18} /> بستن تصویر
          </button>
          <div className={s.zoomStage}>
            <button aria-label="عکس قبلی" onClick={() => movePhoto(-1)}><ArrowRight /></button>
            {active.startsWith('data:') ? (
              <img src={active} alt={p.title} />
            ) : (
              <Picture image={active} alt={p.title} />
            )}
            <button aria-label="عکس بعدی" onClick={() => movePhoto(1)}><ArrowLeft /></button>
          </div>
          <small>{fa(activePhoto + 1)} از {fa(placePhotos.length)} تصویر</small>
        </dialog>
      )}

      <section className={s.photoGallery}>
        <div className={s.heading}>
          <div>
            <span className={s.kicker}>گالری مقصد</span>
            <h2>تصاویر {p.title}</h2>
          </div>
        </div>

        <div className={s.galleryMain}>
          <button
            type="button"
            aria-label="عکس قبلی"
            onClick={() => movePhoto(-1)}
            disabled={placePhotos.length < 2}
          >
            <ArrowRight />
          </button>
          <div
            className={s.galleryImage}
            onClick={() => setZoom(true)}
            role="button"
            tabIndex={0}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') setZoom(true);
            }}
          >
            {active.startsWith('data:') ? (
              <img src={active} alt={`تصویر ${p.title}`} />
            ) : (
              <Picture image={active} alt={`تصویر ${p.title}`} />
            )}
            <span><Maximize2 size={16} /> مشاهده در اندازه بزرگ</span>
          </div>
          <button
            type="button"
            aria-label="عکس بعدی"
            onClick={() => movePhoto(1)}
            disabled={placePhotos.length < 2}
          >
            <ArrowLeft />
          </button>
        </div>

        <div className={s.galleryThumbs}>
          {placePhotos.map((photo, index) => (
            <button
              type="button"
              key={`${photo}-${index}`}
              className={index === activePhoto ? s.thumbActive : ''}
              aria-label={`نمایش عکس ${index + 1}`}
              onClick={() => setActivePhoto(index)}
            >
              {photo.startsWith('data:') ? <img src={photo} alt="" /> : <Picture image={photo} alt="" />}
            </button>
          ))}
        </div>
        <div className={s.galleryCount}>
          {fa(activePhoto + 1)} از {fa(placePhotos.length)} تصویر
        </div>
      </section>

      <div className={s.bento}>
        <section className={s.intro}>
          <span className={s.kicker}>آشنایی با مقصد</span>
          <h2>درباره {p.title}</h2>
          <p>{p.description}</p>
        </section>

        <section className={s.rating}>
          <Star size={25} />
          <span>امتیاز کاربران</span>
          <strong>{p.rating ? `${fa(p.rating)} از ۵` : 'ثبت نشده'}</strong>
          <small>{fa(reviewCount)} دیدگاه ثبت‌شده</small>
          <span>سطح هزینه: {p.financialLevel}</span>
        </section>

        <section className={s.location}>
          <MapPin size={23} />
          <span>موقعیت مقصد</span>
          <strong>{p.city}</strong>
          <small>
            {p.insideCity === null || p.insideCity === undefined
              ? p.outsideCity ? 'خارج از مرکز استان' : 'مرکز استان'
              : p.insideCity ? 'داخل محدوده شهر' : 'خارج از محدوده شهر'}
          </small>
        </section>
      </div>

      <div className={s.details}>
        <section className={s.facilities}>
          <div className={s.heading}>
            <div>
              <span className={s.kicker}>پیش از بازدید</span>
              <h2>امکانات و ویژگی‌ها</h2>
            </div>
            <Compass size={25} />
          </div>

          <div className={s.facilityGrid}>
            {p.facilities.length ? (
              p.facilities.map((facility) => (
                <article key={facility.name}>
                  <span className={s.icon}><FacilityIcon name={facility.name} /></span>
                  <div>
                    <h3>{facility.name}</h3>
                    <p>{facility.description || 'توضیحات این ویژگی هنوز ثبت نشده است.'}</p>
                  </div>
                </article>
              ))
            ) : (
              <p>هنوز ویژگی‌ای ثبت نشده است.</p>
            )}
          </div>

          {themes.length > 0 && (
            <p className={s.note}>موضوع‌های مرتبط: {themes.join(' · ')}</p>
          )}
        </section>

        <section className={s.map}>
          <h2>موقعیت روی نقشه</h2>
          {p.approximateLocation ? (
            <p>موقعیت دقیق ثبت نشده؛ نام مکان را روی نقشه جست‌وجو کن.</p>
          ) : (
            <iframe
              loading="lazy"
              title={`نقشه ${p.title}`}
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${p.lat}%2C${p.lon}`}
            />
          )}
          <a href={mapUrl} target="_blank" rel="noreferrer">
            مشاهده نقشه <ArrowLeft size={17} />
          </a>
        </section>
      </div>

      <Comments id={`place:${p.id}`} initial={p.reviews || []} />

      <Section title="پلن‌کارت‌های مرتبط" href="/plans">
        {related.length ? (
          <div className="grid">
            {related.map((item) => <PlanCard key={item.id} plan={item} />)}
          </div>
        ) : (
          <p>
            هنوز پلن آماده‌ای برای این مکان وجود ندارد.{' '}
            <Link href="/builder">ساخت پلن اختصاصی</Link>
          </p>
        )}
      </Section>
    </div>
  );
}
