'use client';

import { useEffect, useState } from 'react';
import { apiGet } from '@/lib/api-client';
import {
  mapApiPlace,
  type ApiCategoriesResponse,
  type ApiPlacesResponse,
  type ApiProvincesResponse,
} from '@/lib/places-api';
import { fa, places as samplePlaces } from '@/lib/data';
import { Empty, Icon, Options, PlaceCard } from '@/components/ui';
import s from './PlaceList.module.css';

function normalize(value: string) {
  return value
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .trim();
}

export function PlaceList() {
  const [q, query] = useState('');
  const [kind, setKind] = useState('همه');
  const [region, setRegion] = useState('همه استان‌ها');
  const [sort, setSort] = useState(false);
  const [level, setLevel] = useState('همه');

  const [remotePlaces, setRemotePlaces] = useState<ReturnType<typeof mapApiPlace>[]>([]);
  const [regions, setRegions] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [apiState, setApiState] = useState<'loading' | 'ready' | 'offline'>('loading');

  useEffect(() => {
    let active = true;

    async function loadPlaces() {
      try {
        const [placeResponse, provinceResponse, categoryResponse] = await Promise.all([
          apiGet<ApiPlacesResponse>('places'),
          apiGet<ApiProvincesResponse>('provinces').catch((): ApiProvincesResponse => ({ provinces: [] })),
          apiGet<ApiCategoriesResponse>('categories').catch((): ApiCategoriesResponse => ({ categories: [] })),
        ]);

        if (!active) return;

        setRemotePlaces(placeResponse.places.map(mapApiPlace));
        setRegions(provinceResponse.provinces.map((province) => province.name));
        setCategories(categoryResponse.categories.map((category) => category.name));
        setApiState('ready');
      } catch {
        if (!active) return;
        setApiState('offline');
      }
    }

    loadPlaces();

    return () => {
      active = false;
    };
  }, []);

  const sourcePlaces: typeof samplePlaces =
    apiState === 'offline' ? samplePlaces : remotePlaces;
  const categoryNames: string[] =
    categories.length > 0 ? categories : sourcePlaces.map((place) => place.kind);
  const regionNames: string[] =
    regions.length > 0 ? regions : sourcePlaces.map((place) => place.region);
  const categoryOptions: string[] = ['همه', ...new Set<string>(categoryNames)];
  const regionOptions: string[] = ['همه استان‌ها', ...new Set<string>(regionNames)];

  const normalizedQuery = normalize(q);
  const list = sourcePlaces.filter((place) => {
    const matchesLevel = level === 'همه' || place.financialLevel === level;
    const matchesKind = kind === 'همه' || place.kind === kind;
    const matchesRegion = region === 'همه استان‌ها' || place.region === region;
    const searchableText = normalize(`${place.title} ${place.city} ${place.region}`);
    const matchesQuery = !normalizedQuery || searchableText.includes(normalizedQuery);

    return matchesLevel && matchesKind && matchesRegion && matchesQuery;
  });

  if (sort) {
    list.sort((a, b) => b.rating - a.rating);
  }

  return (
    <div className={`wrap page ${s.root}`}>
      <header className={s.hero}>
        <span>مقصدهای ایران</span>
        <h1>کشف مکان‌ها</h1>
        <p>از کوهپایه‌های گیلان تا باغ‌های شیراز، مقصد بعدی‌ات را پیدا کن.</p>
      </header>

      <div className="filter">
        <label className="search">
          <Icon name="search" />
          <input
            aria-label="جست‌وجوی مکان"
            placeholder="نام مکان یا شهر…"
            value={q}
            onChange={(event) => query(event.target.value)}
          />
        </label>

        <select
          aria-label="فیلتر استان"
          value={region}
          onChange={(event) => setRegion(event.target.value)}
        >
          <Options values={regionOptions} />
        </select>

        <select
          aria-label="سطح مالی"
          value={level}
          onChange={(event) => setLevel(event.target.value)}
        >
          <Options values={['همه', 'اقتصادی', 'معمولی', 'لوکس']} />
        </select>

        <button
          className="button secondary"
          aria-pressed={sort}
          onClick={() => setSort(!sort)}
        >
          {sort ? 'ترتیب پیش‌فرض' : 'بالاترین امتیاز'}
        </button>

        <button
          className="button secondary"
          onClick={() => {
            query('');
            setKind('همه');
            setRegion('همه استان‌ها');
            setSort(false);
            setLevel('همه');
          }}
        >
          پاک کردن فیلترها
        </button>
      </div>

      <div className="chips">
        {categoryOptions.map((category) => (
          <button
            key={category}
            className={kind === category ? 'chip on' : 'chip'}
            aria-pressed={kind === category}
            onClick={() => setKind(category)}
          >
            {category}
          </button>
        ))}
      </div>

      {apiState === 'offline' && (
        <p className="muted" role="status">
          ارتباط با سرور برقرار نشد؛ فعلاً داده‌های نمونه نمایش داده می‌شوند.
        </p>
      )}

      <p className="muted">{fa(list.length)} مکان</p>

      {apiState === 'loading' ? (
        <div className="empty">در حال دریافت مکان‌ها از پایگاه داده…</div>
      ) : list.length ? (
        <div className="grid">
          {list.map((place) => (
            <PlaceCard key={place.id} place={place} />
          ))}
        </div>
      ) : (
        <Empty>
          {apiState === 'ready' && remotePlaces.length === 0
            ? 'هنوز مکانی در پایگاه داده ثبت نشده است.'
            : 'مکانی با این فیلترها پیدا نشد.'}
        </Empty>
      )}
    </div>
  );
}
