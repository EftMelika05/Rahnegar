"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Compass,
  MapPin,
  Plus,
  Search,
  Sparkles,
  X,
  Users,
  Wallet,
} from "lucide-react";

import { fa, plans, places, type Plan } from "@/lib/data";
import { useStore, put, uid } from "@/lib/state";

import {
  cities,
  candidates,
  themes,
  provinceOf,
  capitalOf,
  publicPlans,
  validSchedule,
  normalizeMeals,
  isFood,
} from "@/lib/planner";

import { Picture, Options } from "@/components/ui";
import { ActivityEditor } from "./ActivityEditor";
import { valid } from "./helpers";
import { JalaliPicker } from "./JalaliPicker";
import { todayISO, addDays, formatDate } from "@/lib/jalali";
import { clonePlan, newTrip } from "@/lib/tripFlow";
import { ThemeIcon } from "./ThemeIcon";
import s from "./TripStudio.module.css";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "/backend-api";
const today = todayISO;

type ApiProvince = {
  province_id: number;
  name: string;
};

type ApiPlace = {
  place_id: number;
  slug: string;
  name: string;
  city_name: string;
  province_name: string;
  category_name: string;
  cover_image: string | null;
};

function getCookie(name: string) {
  if (typeof document === "undefined") return "";

  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);

  if (parts.length === 2) {
    return decodeURIComponent(parts.pop()!.split(";").shift() || "");
  }

  return "";
}

export function Builder() {
  const { data, ready, update, notice } = useStore();
  const router = useRouter();
  const params = useSearchParams();

  const id = params.get("plan");

  const source = [
    ...plans,
    ...data.custom,
    ...publicPlans(data.published),
  ].find((p) => p.id === id);

const [plan, E] = useState<Plan | null>(null);
const [city, C] = useState<string>(
  cities.includes("کرمان") ? "کرمان" : cities[0] || "کرمان",
);

  const [start, S] = useState(today);
  const [end, F] = useState(today);
  const [budget, B] = useState("معمولی");
  const [type, T] = useState("دونفره");
  const [outside, O] = useState(false);
  const [wanted, W] = useState<string[]>([]);
  const [preferences, P] = useState<string[][]>([]);
  const [query, Q] = useState("");
  const [step, stepTo] = useState(1);

  const [apiPlaces, setApiPlaces] = useState<ApiPlace[]>([]);
  const [placesLoading, setPlacesLoading] = useState(false);
  const [placesError, setPlacesError] = useState("");
  const [generating, setGenerating] = useState(false);

  const initialized = useRef<string | null>(null);
  const preview = useRef<HTMLElement>(null);

  // دریافت مکان‌های استان انتخاب‌شده از بک‌اند
  useEffect(() => {
    let cancelled = false;

    async function loadPlaces() {
      setPlacesLoading(true);
      setPlacesError("");
      setApiPlaces([]);

      try {
        // دریافت فهرست استان‌ها
        const provincesResponse = await fetch("/backend-api/provinces/", {
          method: "GET",
          credentials: "include",
        });

        const provincesData = await provincesResponse.json();

        if (!provincesResponse.ok) {
          throw new Error(
            provincesData.message || "دریافت استان‌ها ناموفق بود.",
          );
        }

        const provinces: ApiProvince[] = provincesData.provinces || [];

        const province = provinces.find((p) => p.name === city);

        if (!province) {
          throw new Error(`استان ${city} در دیتابیس پیدا نشد.`);
        }

        // دریافت مکان‌های استان
        const placesResponse = await fetch(
          `/backend-api/places/?province_id=${province.province_id}`,
          {
            method: "GET",
            credentials: "include",
          },
        );

        const placesData = await placesResponse.json();

        if (!placesResponse.ok) {
          throw new Error(placesData.message || "دریافت مکان‌ها ناموفق بود.");
        }

        if (!Array.isArray(placesData.places)) {
          throw new Error("ساختار پاسخ مکان‌ها معتبر نیست.");
        }

        if (!cancelled) {
          setApiPlaces(placesData.places);
        }
      } catch (error) {
        if (!cancelled) {
          setApiPlaces([]);
          setPlacesError(
            error instanceof Error
              ? error.message
              : "خطا در دریافت اطلاعات مکان‌ها.",
          );
        }
      } finally {
        if (!cancelled) {
          setPlacesLoading(false);
        }
      }
    }

    loadPlaces();

    return () => {
      cancelled = true;
    };
  }, [city]);

  // مقداردهی اولیه پلن قبلی
  useEffect(() => {
    if (!ready) return;

    if (!id) {
      if (initialized.current) {
        initialized.current = null;
        E(null);
        stepTo(1);
      }
      return;
    }

    if (!source || initialized.current === source.id) return;

    initialized.current = source.id;

    C(provinceOf(source.city));

    const own = data.custom.some((p) => p.id === source.id);

    const first = own && source.start ? source.start : today();

    const last =
      own && source.end ? source.end : addDays(first, source.days - 1);

    S(first);
    F(last);
    B(source.budget);
    T(source.type);

    const sourceOutside =
      !!source.outside ||
      source.activities.some(
        (a) =>
          a.place &&
          !candidates(source.city, false).some((p) => p.id === a.place) &&
          candidates(source.city, true).some((p) => p.id === a.place),
      );

    O(sourceOutside);
    W(source.wanted || []);

    P(
      source.dayThemes?.map((x) => [...x]) ||
        source.themes?.map((x) => [x]) ||
        [],
    );

    E({
      ...normalizeMeals(clonePlan(source, !own, uid), uid),
      city: provinceOf(source.city),
      outside: sourceOutside,
      start: first,
      end: last,
    });

    stepTo(2);
  }, [ready, source, id]);

  const rawDays =
    Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1;

  const days = Math.max(1, Math.min(14, rawDays || 1));

  // ارتباط slug و place_id
  const apiPlaceBySlug = new Map(apiPlaces.map((p) => [p.slug, p]));

  const apiPlaceById = new Map(apiPlaces.map((p) => [String(p.place_id), p]));

  // فقط مکان‌هایی که هم در فرانت و هم در دیتابیس وجود دارند
  const pool = candidates(city, outside).filter((p) =>
    apiPlaceBySlug.has(p.id),
  );

  const selected = pool.filter((p) => wanted.includes(p.id));

  const results = pool.filter(
    (p) =>
      !isFood(p.kind) &&
      !wanted.includes(p.id) &&
      `${p.title} ${p.kind} ${p.city}`.includes(query.trim()),
  );

  const selectTheme = (i: number, theme: string) =>
    P((prev) => {
      const next = Array.from(
        { length: days },
        (_, j) => prev[j] || ["ترکیبی"],
      );

      const old = next[i];

      const updated =
        theme === "ترکیبی"
          ? ["ترکیبی"]
          : old.includes(theme)
            ? old.filter((x) => x !== theme)
            : [...old.filter((x) => x !== "ترکیبی"), theme];

      next[i] = updated.length ? updated : ["ترکیبی"];

      return next;
    });

  // تولید برنامه با بک‌اند
  async function generate() {
    if (!Number.isFinite(rawDays) || rawDays < 1 || rawDays > 14) {
      return notice("بازه سفر باید ۱ تا ۱۴ روز باشد.");
    }

    if (placesLoading) {
      return notice("لطفاً صبر کن تا مکان‌های استان دریافت شوند.");
    }

    if (placesError) {
      return notice(placesError);
    }

    if (!apiPlaces.length) {
      return notice("برای این استان مکانی در دیتابیس ثبت نشده است.");
    }

    const chosen = Array.from(
      { length: days },
      (_, i) => preferences[i] || ["ترکیبی"],
    );

    // تبدیل slug به place_id
    const wantedIds = selected.map((p) => apiPlaceBySlug.get(p.id)?.place_id);

    if (wantedIds.some((id) => typeof id !== "number")) {
      return notice("شناسه یکی از مکان‌های انتخابی پیدا نشد.");
    }

    const payload = {
      city,
      start,
      end,
      days,
      budget,
      type,
      outside,
      themes: chosen.map((x) => x.join("، ")),
      dayThemes: chosen,
      wanted: wantedIds,
    };

    setGenerating(true);

    try {
      const response = await fetch("/backend-api/plans/generate/", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": getCookie("csrftoken"),
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok || !result.success || !result.plan) {
        throw new Error(result.message || "تولید برنامه سفر ناموفق بود.");
      }

      const backendPlan = result.plan;

      // تبدیل شناسه عددی مکان‌ها به slug
      const activities = backendPlan.activities.map((activity: any) => {
        const matchedPlace =
          activity.place !== null
            ? apiPlaceById.get(String(activity.place))
            : undefined;

        return {
          id: String(activity.id),
          day: Number(activity.day),
          title: activity.title,
          time: activity.time,
          endTime: activity.endTime || undefined,
          duration: activity.duration,
          kind: activity.kind,
          distance: activity.distance ?? undefined,
          place: matchedPlace?.slug,
        };
      });

      // تبدیل wanted دریافتی از بک‌اند به slug
      const wantedSlugs = (backendPlan.wanted || [])
        .map((placeId: any) => apiPlaceById.get(String(placeId))?.slug)
        .filter((slug: string | undefined): slug is string => Boolean(slug));

      // Picture از کلید تصاویر محلی استفاده می‌کند
      const firstPlaceSlug = activities.find((a) => a.place)?.place;

      const localImage =
        places.find((p) => p.id === firstPlaceSlug)?.image ||
        selected[0]?.image ||
        "hero";

      const generatedPlan: Plan = {
        id: String(backendPlan.id),
        title: backendPlan.title,
        city: backendPlan.city,
        days: Number(backendPlan.days),
        budget: backendPlan.budget,
        type: backendPlan.type,
        image: localImage,
        description: backendPlan.description || "",
        start: backendPlan.start,
        end: backendPlan.end,
        outside: backendPlan.outside,
        themes: backendPlan.themes || [],
        dayThemes: backendPlan.dayThemes || [],
        wanted: wantedSlugs,
        activities,
      };

      E({
        ...generatedPlan,
        id: plan?.id || generatedPlan.id,
      });

      stepTo(2);

      requestAnimationFrame(() =>
        preview.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        }),
      );
    } catch (error) {
      notice(error instanceof Error ? error.message : "خطا در ارتباط با سرور.");
    } finally {
      setGenerating(false);
    }
  }

  function save(run: boolean) {
    if (
      !plan ||
      !valid(plan) ||
      !validSchedule(plan) ||
      plan.activities.some((a) => a.endTime && a.endTime <= a.time)
    ) {
      return notice("مکان همه وعده‌ها و ترتیب ساعت فعالیت‌ها را بررسی کن.");
    }

    if (run && data.active) {
      return notice("ابتدا سفر فعلی را پایان بده.");
    }

    const copy = clonePlan(plan, false, uid);

    E(copy);

    update((d) => ({
      ...d,
      custom: put(d.custom, copy),
      active: run ? newTrip(copy, uid) : d.active,
    }));

    if (run) {
      router.push("/active-trip");
    } else {
      notice("برنامه ذخیره شد.");
    }
  }

  if (id && ready && !source) {
    return (
      <main className={`${s.studio} wrap page`}>
        <section className={s.formCard}>
          <h1>این پلن پیدا نشد.</h1>
          <button className={s.primary} onClick={() => router.push("/builder")}>
            ساخت برنامه تازه
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className={`${s.studio} wrap page`}>
      <header className={s.hero}>
        <Picture image="hero" />
        <div>
          <span className={s.kicker}>ره‌نگار / دفتر برنامه‌ریزی</span>
          <h1>هر روز، یک داستان تازه.</h1>
          <p>مقصدت را انتخاب کن؛ مسیر دلخواهت را خودت بساز.</p>
        </div>
        <Compass size={48} strokeWidth={1} />
      </header>

      <nav className={s.steps} aria-label="مراحل ساخت پلن">
        <button
          type="button"
          className={step === 1 ? s.stepOn : ""}
          onClick={() => stepTo(1)}
        >
          <b>۰۱</b> مشخصات سفر
        </button>

        <span />

        <button
          type="button"
          disabled={!plan}
          className={step === 2 ? s.stepOn : ""}
          onClick={() => stepTo(2)}
        >
          <b>۰۲</b> برنامه روزانه
        </button>
      </nav>

      {step === 1 ? (
        <form
          className={s.formCard}
          onSubmit={(e) => {
            e.preventDefault();
            generate();
          }}
        >
          <div className={s.sectionTitle}>
            <div>
              <small>TRIP PREFERENCES</small>
              <h2>سفر تو از اینجا شروع می‌شود</h2>
              <p>
                اطلاعات اولیه را وارد کن تا برنامه متناسب با سلیقه‌ات ساخته شود.
              </p>
            </div>
            <Compass size={30} />
          </div>

          <div className={s.fields}>
            <label>
              <span>
                <MapPin size={17} /> استان مقصد
              </span>
              <select
                value={city}
                onChange={(e) => {
                  C(e.target.value);
                  W([]);
                  Q("");
                }}
              >
                <Options values={cities} />
              </select>
            </label>

            <label>
              <span>
                <Users size={17} /> نوع سفر
              </span>
              <select value={type} onChange={(e) => T(e.target.value)}>
                <Options
                  values={["دونفره", "خانوادگی", "دوستانه", "تک‌نفره"]}
                />
              </select>
            </label>

            <JalaliPicker
              label="شروع سفر"
              value={start}
              onChange={(v) => {
                S(v);
                if (v > end) F(v);
              }}
            />

            <JalaliPicker
              label="پایان سفر"
              min={start}
              value={end}
              onChange={F}
            />

            <label>
              <span>
                <Wallet size={17} /> سطح مالی
              </span>
              <select value={budget} onChange={(e) => B(e.target.value)}>
                <Options values={["اقتصادی", "معمولی", "لوکس"]} />
              </select>
            </label>

            <div>
              <strong>امکان خروج از شهر {capitalOf(city)}</strong>
              <div className={s.segment}>
                <button
                  type="button"
                  aria-pressed={!outside}
                  onClick={() => {
                    O(false);
                    W((w) =>
                      w.filter((id) =>
                        candidates(city, false).some((p) => p.id === id),
                      ),
                    );
                  }}
                >
                  خیر
                </button>

                <button
                  type="button"
                  aria-pressed={outside}
                  onClick={() => O(true)}
                >
                  بله
                </button>
              </div>
            </div>
          </div>

          <div className={s.subsection}>
            <div className={s.sectionTitle}>
              <div>
                <h3>مکان‌هایی که حتماً می‌خواهم ببینم</h3>
                <p>مکان‌ها را جست‌وجو و به لیست شخصی‌ات اضافه کن.</p>
              </div>

              <span className={s.tag}>{fa(selected.length)} انتخاب</span>
            </div>

            <label className={s.search}>
              <Search size={19} />
              <input
                value={query}
                onChange={(e) => Q(e.target.value)}
                placeholder="نام مکان، شهر یا دسته‌بندی"
              />
            </label>

            {placesLoading && (
              <p className={s.hint}>در حال دریافت مکان‌های استان از سرور...</p>
            )}

            {placesError && <p className={s.warning}>{placesError}</p>}

            <div className={s.placeGrid}>
              <div className={s.placeList}>
                <small>مکان‌های پیشنهادی</small>

                {results.length
                  ? results.map((p) => (
                      <button
                        type="button"
                        className={s.placeRow}
                        key={p.id}
                        onClick={() => W((w) => [...w, p.id])}
                      >
                        <Picture image={p.image} />

                        <span>
                          <strong>{p.title}</strong>
                          <small>
                            {p.city} · {p.kind}
                          </small>
                        </span>

                        <Plus size={19} />
                      </button>
                    ))
                  : !placesLoading && (
                      <p>مکان دیگری برای این جست‌وجو پیدا نشد.</p>
                    )}
              </div>

              <div className={s.placeList}>
                <small>لیست من</small>

                {selected.length ? (
                  selected.map((p) => (
                    <button
                      type="button"
                      className={s.placeRow}
                      key={p.id}
                      onClick={() => W((w) => w.filter((x) => x !== p.id))}
                    >
                      <Picture image={p.image} />

                      <span>
                        <strong>{p.title}</strong>
                        <small>{p.kind}</small>
                      </span>

                      <X size={18} />
                    </button>
                  ))
                ) : (
                  <p>هنوز مکانی انتخاب نکرده‌ای.</p>
                )}
              </div>
            </div>
          </div>

          <div className={s.subsection}>
            <div className={s.sectionTitle}>
              <div>
                <h3>حال‌وهوای هر روز</h3>
                <p>برای هر روز یک یا چند تم انتخاب کن.</p>
              </div>

              <span className={s.tag}>{fa(days)} روز</span>
            </div>

            <div className={s.themeGrid}>
              {Array.from({ length: days }, (_, i) => (
                <div className={s.themeCard} key={i}>
                  <strong>روز {fa(i + 1)}</strong>

                  <div className={s.chips}>
                    {themes.map((theme) => (
                      <button
                        type="button"
                        key={theme}
                        aria-pressed={(preferences[i] || ["ترکیبی"]).includes(
                          theme,
                        )}
                        onClick={() => selectTheme(i, theme)}
                      >
                        <ThemeIcon theme={theme} /> {theme}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={s.bottom}>
            <small>
              برنامه پیشنهادی قابل ویرایش است و هزینه‌ای برای سفر تعیین نمی‌شود.
            </small>

            <button
              className={s.primary}
              disabled={generating || placesLoading}
            >
              {generating ? (
                "در حال ساخت برنامه..."
              ) : (
                <>
                  <Sparkles size={20} />
                  ساخت برنامه سفر
                  <ArrowLeft size={18} />
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        plan && (
          <section ref={preview} className={s.preview}>
            <div className={s.sectionTitle}>
              <div>
                <small>YOUR PERSONAL ITINERARY</small>
                <h2>{plan.title}</h2>
                <p>
                  {fa(plan.days)} روز · {plan.type} · {plan.budget}
                  {plan.start
                    ? ` · ${formatDate(plan.start)} تا ${formatDate(plan.end)}`
                    : ""}
                </p>
              </div>

              <button className={s.secondary} onClick={() => stepTo(1)}>
                بازگشت به مشخصات
              </button>
            </div>

            <div className={s.formCard}>
              <div className={s.sectionTitle}>
                <div>
                  <h3>تاریخ پیشنهادی سفر</h3>
                  <p>
                    برای حفظ فعالیت‌های همین پلن، تاریخ شروع را اینجا انتخاب کن.
                  </p>
                </div>
              </div>

              <div className={s.fields}>
                <JalaliPicker
                  label="شروع سفر"
                  value={plan.start || start}
                  onChange={(v) => {
                    const last = addDays(v, plan.days - 1);
                    S(v);
                    F(last);
                    E({ ...plan, start: v, end: last });
                  }}
                />

                <div>
                  <span>پایان سفر</span>
                  <p>{formatDate(plan.end || end)}</p>
                </div>
              </div>
            </div>

            {(plan.wanted || []).some(
              (id) => !plan.activities.some((a) => a.place === id),
            ) && (
              <p className={s.warning}>
                برخی مکان‌های ضروری در برنامه جا نشده‌اند؛ با تغییر مکان
                فعالیت‌ها یا افزایش تعداد روزها آن‌ها را اضافه کن.
              </p>
            )}

            <ActivityEditor plan={plan} onChange={E} />

            <p className={s.hint}>
              موقعیت‌های جدید در حد شهر هستند؛ ساعت بازدید، سرو صبحانه، مسیر و
              ساعت کاری رستوران‌ها را قبل از سفر بررسی کن. اگر مکانی ثبت نشده
              باشد، آن روز قابل تأیید نیست.
            </p>

            <div className={s.bottom}>
              <button className={s.secondary} onClick={() => save(false)}>
                ذخیره پلن
              </button>

              <button
                className={s.secondary}
                onClick={() => router.push("/panel/plancards")}
              >
                دفتر مسیرهای من
              </button>

              <button className={s.primary} onClick={() => save(true)}>
                <Check size={19} />
                تأیید و شروع سفر
              </button>
            </div>
          </section>
        )
      )}
    </main>
  );
}
