'use client';

import { useEffect, useState } from 'react';
import { apiGet } from '@/lib/api-client';
import {
  mapApiPlace,
  type ApiCategoriesResponse,
  type ApiCitiesResponse,
  type ApiPlacesResponse,
  type ApiProvincesResponse,
  type PlaceWithApiData,
} from '@/lib/places-api';
import { fa, places as samplePlaces } from '@/lib/data';
import { Empty, Icon, Options, PlaceCard } from '@/components/ui';
import s from './PlaceList.module.css';

const budgetValues: Record<string, 'economical' | 'normal' | 'luxury'> = {
  اقتصادی: 'economical',
  معمولی: 'normal',
  لوکس: 'luxury',
};

function normalize(value: string) {
  return value
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .trim()
    .toLowerCase();
}

type ApiState = 'loading' | 'ready' | 'offline';

export function PlaceList() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('همه');
  const [province, setProvince] = useState('همه استان‌ها');
  const [cityId, setCityId] = useState('');
  const [budget, setBudget] = useState('همه سطوح مالی');
  const [insideCity, setInsideCity] = useState('');
  const [sortByRating, setSortByRating] = useState(false);

  const [provinces, setProvinces] = useState<ApiProvincesResponse['provinces']>([]);
  const [cities, setCities] = useState<ApiCitiesResponse['cities']>([]);
  const [categories, setCategories] = useState<ApiCategoriesResponse['categories']>([]);
  const [remotePlaces, setRemotePlaces] = useState<PlaceWithApiData[]>([]);

  const [apiState, setApiState] = useState<ApiState>('loading');
  const [isFetchingPlaces, setIsFetchingPlaces] = useState(false);

  // دریافت گزینه‌های استان، شهر و دسته‌بندی از دیتابیس
  useEffect(() => {
    let active = true;

    async function loadFilterOptions() {
      try {
        const [provinceResponse, cityResponse, categoryResponse] = await Promise.all([
          apiGet<ApiProvincesResponse>('provinces'),
          apiGet<ApiCitiesResponse>('cities'),
          apiGet<ApiCategoriesResponse>('categories'),
        ]);

        if (!active) return;

        setProvinces(provinceResponse.provinces);
        setCities(cityResponse.cities);
        setCategories(categoryResponse.categories);
        setApiState('ready');
      } catch {
        if (!active) return;
        setApiState('offline');
      }
    }

    loadFilterOptions();

    return () => {
      active = false;
    };
  }, []);

  const selectedProvince = provinces.find((item) => item.name === province);
  const availableCities = cities.filter(
    (item) => province === 'همه استان‌ها' || item.province_id === selectedProvince?.province_id
  );
  const selectedCity = cities.find((item) => String(item.city_id) === cityId);
  const selectedCategory = categories.find((item) => item.name === category);

  // با تغییر هر فیلتر، فهرست مکان‌ها دوباره از API دریافت می‌شود.
  useEffect(() => {
    if (apiState !== 'ready') return;

    let active = true;
    const timer = window.setTimeout(async () => {
      setIsFetchingPlaces(true);

      try {
        const response = await apiGet<ApiPlacesResponse>('places', {
          search: search.trim() || undefined,
          province_id: selectedProvince?.province_id,
          city_id: selectedCity?.city_id,
          category_id: selectedCategory?.category_id,
          budget_level: budget === 'همه سطوح مالی' ? undefined : budgetValues[budget],
          inside_city:
            insideCity === '' ? undefined : insideCity === 'true',
          sort_by: sortByRating ? 'rating' : 'newest',
        });

        if (!active) return;
        setRemotePlaces(response.places.map(mapApiPlace));
      } catch {
        if (!active) return;
        setApiState('offline');
      } finally {
        if (active) setIsFetchingPlaces(false);
      }
    }, search.trim() ? 300 : 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [
    apiState,
    search,
    selectedProvince?.province_id,
    selectedCity?.city_id,
    selectedCategory?.category_id,
    budget,
    insideCity,
    sortByRating,
  ]);

  const provinceOptions = [
    'همه استان‌ها',
    ...(apiState === 'ready'
      ? provinces.map((item) => item.name)
      : [...new Set(samplePlaces.map((item) => item.region))]),
  ];

  const categoryOptions = [
    'همه',
    ...(apiState === 'ready'
      ? categories.map((item) => item.name)
      : [...new Set(samplePlaces.map((item) => item.kind))]),
  ];

  const cityOptions =
    apiState === 'ready'
      ? availableCities.map((item) => ({
          value: String(item.city_id),
          label:
            province === 'همه استان‌ها'
              ? `${item.name} (${item.province_name})`
              : item.name,
        }))
      : [...new Set(samplePlaces.map((item) => item.city))].map((name) => ({
          value: name,
          label: name,
        }));

  // فقط در حالت قطع ارتباط، فیلترها روی داده‌های نمونه اعمال می‌شوند.
  const localPlaces = apiState === 'offline'
    ? samplePlaces.filter((place) => {
        const normalizedSearch = normalize(search);
        const searchableText = normalize(
          `${place.title} ${place.description} ${place.city} ${place.region} ${place.kind}`
        );
        const sampleCity = selectedCity?.name || cityOptions.find((item) => item.value === cityId)?.label.split(' (')[0];
        const placeInsideCity =
          'insideCity' in place && typeof place.insideCity === 'boolean'
            ? place.insideCity
            : !place.outsideCity;

        return (
          (!normalizedSearch || searchableText.includes(normalizedSearch)) &&
          (category === 'همه' || place.kind === category) &&
          (province === 'همه استان‌ها' || place.region === province) &&
          (!cityId || place.city === sampleCity) &&
          (
            budget === 'همه سطوح مالی' ||
            place.financialLevel === budget ||
            place.financialLevel === 'بدون سطح هزینه' ||
            place.financialLevel === 'ثبت نشده'
          ) &&
          (insideCity === '' || placeInsideCity === (insideCity === 'true'))
        );
      })
    : remotePlaces;

  const displayedPlaces = [...localPlaces];
  if (sortByRating && apiState === 'offline') {
    displayedPlaces.sort((a, b) => b.rating - a.rating);
  }

  const isLoading = apiState === 'loading' || isFetchingPlaces;

  function clearFilters() {
    setSearch('');
    setCategory('همه');
    setProvince('همه استان‌ها');
    setCityId('');
    setBudget('همه سطوح مالی');
    setInsideCity('');
    setSortByRating(false);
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
            placeholder="نام مکان، شهر یا توضیحات…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>

        <select
          aria-label="فیلتر استان"
          value={province}
          onChange={(event) => {
            setProvince(event.target.value);
            setCityId('');
          }}
        >
          <Options values={provinceOptions} />
        </select>

        <select
          aria-label="فیلتر شهر"
          value={cityId}
          onChange={(event) => setCityId(event.target.value)}
        >
          <option value="">همه شهرها</option>
          {cityOptions.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>

        <select
          aria-label="سطح هزینه"
          value={budget}
          onChange={(event) => setBudget(event.target.value)}
        >
          <Options values={['همه سطوح مالی', 'اقتصادی', 'معمولی', 'لوکس']} />
        </select>

        <select
          aria-label="محدوده شهر"
          value={insideCity}
          onChange={(event) => setInsideCity(event.target.value)}
        >
          <option value="">داخل یا خارج شهر</option>
          <option value="true">داخل محدوده شهر</option>
          <option value="false">خارج از محدوده شهر</option>
        </select>

        <button
          className="button secondary"
          aria-pressed={sortByRating}
          onClick={() => setSortByRating((current) => !current)}
        >
          {sortByRating ? 'ترتیب پیش‌فرض' : 'بالاترین امتیاز'}
        </button>

        <button className="button secondary" onClick={clearFilters}>
          پاک کردن فیلترها
        </button>
      </div>

      <div className="chips">
        {categoryOptions.map((item) => (
          <button
            key={item}
            className={category === item ? 'chip on' : 'chip'}
            aria-pressed={category === item}
            onClick={() => setCategory(item)}
          >
            {item}
          </button>
        ))}
      </div>

      {apiState === 'offline' && (
        <p className="muted" role="status">
          ارتباط با سرور برقرار نشد؛ فعلاً داده‌های نمونه نمایش داده می‌شوند.
        </p>
      )}

      <p className="muted">{fa(displayedPlaces.length)} مکان</p>

      {isLoading ? (
        <div className="empty" role="status">
          در حال دریافت مکان‌ها از پایگاه داده…
        </div>
      ) : displayedPlaces.length > 0 ? (
        <div className="grid">
          {displayedPlaces.map((place) => (
            <PlaceCard key={place.id} place={place} />
          ))}
        </div>
      ) : (
        <Empty>
          {apiState === 'ready'
            ? 'مکانی با این مشخصات در پایگاه داده پیدا نشد.'
            : 'مکانی با این فیلترها پیدا نشد.'}
        </Empty>
      )}
    </div>
  );
}
