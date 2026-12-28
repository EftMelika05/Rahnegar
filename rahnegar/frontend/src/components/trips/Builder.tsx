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
import { fa, type Plan } from "@/lib/data";
import { useStore } from "@/lib/state";
import {
  getProvinces,
  getCities,
  getCategories,
  getPlaces,
  getPlace,
} from "@/lib/places-api";
import {
  generatePlanFromServer,
  getPlanFromServer,
  savePlanToServer,
} from "@/lib/plans-api";
import { useApiResource, apiErrorMessage } from "@/lib/use-api-resource";
import { Picture, Options } from "@/components/ui";
import { ApiStatus } from "@/components/ui/ApiStatus";
import { ActivityEditor } from "./ActivityEditor";
import { JalaliPicker } from "./JalaliPicker";
import { todayISO, formatDate, dateRangeFromStart } from "@/lib/jalali";
import { ThemeIcon } from "./ThemeIcon";
import { TravelAssistant, AssistantChoices } from "./TravelAssistant";
import { startExecution } from "@/lib/executions-api";
import s from "./TripStudio.module.css";
import a from "./TravelAssistant.module.css";
const travelTypes = ["دونفره", "خانوادگی", "دوستانه", "تک‌نفره"],
  budgets = ["اقتصادی", "معمولی", "لوکس"];
const isFood = (kind: string) => kind === "رستوران" || kind === "کافه";
export function Builder() {
  const { data, notice, pendingPlan, setPendingPlan, refreshActiveTrip } =
      useStore(),
    router = useRouter(),
    params = useSearchParams();
  const id = params.get("plan");
  const [plan, E] = useState<Plan | null>(pendingPlan),
    [city, C] = useState(pendingPlan?.city || ""),
    [start, S] = useState(pendingPlan?.start || todayISO()),
    [end, F] = useState(pendingPlan?.end || todayISO()),
    [budget, B] = useState(pendingPlan?.budget || "معمولی"),
    [type, T] = useState(pendingPlan?.type || "دونفره"),
    [outside, O] = useState(!!pendingPlan?.outside),
    [wanted, W] = useState<string[]>(pendingPlan?.wanted || []),
    [preferences, P] = useState<string[][]>(pendingPlan?.dayThemes || []),
    [query, Q] = useState(""),
    [step, stepTo] = useState(pendingPlan ? 2 : 1),
    [mode, setMode] = useState<"chat" | "manual">("chat"),
    [chatStep, setChatStep] = useState(0),
    [generating, G] = useState(false),
    [saving, SS] = useState(false),
    [generationError, GE] = useState("");
  const inFlight = useRef(false),
    saveFlight = useRef(false),
    preview = useRef<HTMLElement>(null),
    loadedPlan = useRef<string | null>(null);
  useEffect(() => {
    if (pendingPlan) setPendingPlan(null);
  }, []);
  const provinces = useApiResource("builder-provinces", (signal) =>
    getProvinces(signal),
  );
  const province = provinces.data?.find((p) => p.name === city);
  useEffect(() => {
    if (provinces.data?.length && !city) C(provinces.data[0].name);
  }, [provinces.data, city]);
  const cityRows = useApiResource(
    province ? `builder-cities:${province.province_id}` : null,
    (signal) => getCities(province?.province_id, signal),
  );
  const capital = cityRows.data?.find((c) => c.is_provincial_capital);
  const categories = useApiResource("builder-categories", (signal) =>
    getCategories(signal),
  );
  const catalog = useApiResource(
    province && (outside || capital)
      ? `builder-places:${province.province_id}:${outside ? "all" : capital?.city_id}`
      : null,
    (signal) =>
      getPlaces(
        {
          province_id: province?.province_id,
          city_id: outside ? undefined : capital?.city_id,
        },
        signal,
      ),
  );
  const source = useApiResource(id ? `builder-source:${id}` : null, (signal) =>
    getPlanFromServer(id!, signal),
  );
  // Saved/ready plans are read from the server. Personalization makes a new unsaved draft, not an update to the original.
  useEffect(() => {
    const p = source.data;
    if (!p || loadedPlan.current === id) return;
    loadedPlan.current = id;
    const dates = dateRangeFromStart(todayISO(), p.days);
    const copy = { ...p, ...dates, savedId: undefined, id: p.id };
    E(copy);
    C(p.city);
    S(dates.start);
    F(dates.end);
    B(p.budget);
    T(p.type);
    O(!!p.outside);
    W(p.wanted || []);
    P(p.dayThemes || []);
    stepTo(2);
  }, [source.data, id]);
  const daysRaw =
      Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1,
    days = Math.max(1, Math.min(14, daysRaw || 1)),
    dateValid = Number.isFinite(daysRaw) && daysRaw >= 1 && daysRaw <= 14;
  const pool = catalog.data || [],
    selected = pool.filter((p) => wanted.includes(p.id)),
    results = pool.filter(
      (p) =>
        !isFood(p.kind) &&
        !wanted.includes(p.id) &&
        `${p.title} ${p.city} ${p.kind}`.includes(query.trim()),
    );
  const missingIds = [
    ...new Set(
      (plan?.activities || [])
        .map((x) => x.place)
        .filter((x): x is string => !!x && !pool.some((p) => p.id === x)),
    ),
  ];
  const extraPlaces = useApiResource(
    step === 2 && missingIds.length
      ? `builder-extra:${missingIds.join(",")}`
      : null,
    (signal) => Promise.all(missingIds.map((id) => getPlace(id, signal))),
  );
  const previewCatalog = [
    ...pool,
    ...(extraPlaces.data || []).filter((p) => !pool.some((x) => x.id === p.id)),
  ];
  const themes = [
    "ترکیبی",
    ...(categories.data || [])
      .map((c) => c.name)
      .filter((c) => !isFood(c) && c !== "ترکیبی"),
  ];
  const chooseCity = (v: string) => {
    if (v !== city) {
      C(v);
      W([]);
      Q("");
      GE("");
    }
  };
  const chooseOutside = (v: boolean) => {
    if (v !== outside) {
      O(v);
      W([]);
      Q("");
      GE("");
    }
  };
  const changeStart = (v: string) => {
    S(v);
    if (v > end) F(v);
  };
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
  const loading =
    provinces.loading ||
    cityRows.loading ||
    categories.loading ||
    catalog.loading;
  const error =
    provinces.error || cityRows.error || categories.error || catalog.error;
  const generationBlock = !dateValid
    ? "بازه سفر باید ۱ تا ۱۴ روز باشد."
    : loading
      ? "در حال دریافت اطلاعات مقصد از سرور…"
      : error ||
        (!province
          ? "ابتدا استان مقصد را انتخاب کن."
          : !outside && !capital
            ? "مرکز استان در دیتابیس مشخص نشده است."
            : !pool.length
              ? "هنوز مکانی در این محدوده ثبت نشده است."
              : "");
  const retry = () => {
    GE("");
    provinces.retry();
    cityRows.retry();
    categories.retry();
    catalog.retry();
  };
  async function generate() {
    if (inFlight.current) return;
    GE("");
    if (generationBlock) {
      GE(generationBlock);
      return;
    }
    if (wanted.some((id) => !pool.some((p) => p.id === id))) {
      GE("مکان‌های انتخابی را دوباره بررسی کن.");
      return;
    }
    const chosen = Array.from({ length: days }, (_, i) =>
      preferences[i]?.length ? preferences[i] : ["ترکیبی"],
    );
    inFlight.current = true;
    G(true);
    try {
      const p = await generatePlanFromServer({
        city,
        start,
        end,
        days,
        budget,
        type,
        outside,
        themes: chosen.map((x) => x.join("، ")),
        dayThemes: chosen,
        wanted: selected.map((p) => Number(p.id)),
      });
      E(p);
      stepTo(2);
      requestAnimationFrame(() =>
        preview.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
    } catch (err) {
      GE(apiErrorMessage(err));
    } finally {
      inFlight.current = false;
      G(false);
    }
  }
  function editPlan(p: Plan) {
    E({ ...p, savedId: undefined });
  }

  async function save(run: boolean) {
    if (!plan || saveFlight.current) return;

    if (!data.user) {
      setPendingPlan(plan);
      notice(
        "برای ادامه ابتدا وارد حساب شو. برنامه‌ات در همین نشست حفظ می‌شود.",
      );
      router.push("/auth?mode=login&returnTo=%2Fbuilder");
      return;
    }

    if (plan.savedId && !run) {
      notice("این نسخه قبلاً در سرور ذخیره شده است.");
      return;
    }

    if (
      !plan.title.trim() ||
      !plan.activities.length ||
      plan.activities.some(
        (x) => !x.title.trim() || !x.time || !x.endTime || x.endTime <= x.time,
      )
    ) {
      notice("عنوان و ساعت فعالیت‌ها را بررسی کن.");
      return;
    }

    saveFlight.current = true;
    SS(true);

    try {
      let savedId = plan.savedId;

      // ابتدا پلن را در سرور ذخیره می‌کنیم.
      if (!savedId) {
        savedId = await savePlanToServer(plan);
        E({ ...plan, savedId });
      }

      // اگر درخواست فقط ذخیره بود، همین‌جا تمام می‌شود.
      if (!run) {
        notice("برنامه با موفقیت در سرور ذخیره شد.");
        return;
      }

      // ایجاد اجرای واقعی سفر در بک‌اند
      const execution = await startExecution({
        plan_card_id: savedId,
        start_date: plan.start,
      });

      await refreshActiveTrip();

      notice("سفر با موفقیت شروع شد.");
      router.push("/active-trip");
    } catch (err) {
      notice(apiErrorMessage(err));
    } finally {
      saveFlight.current = false;
      SS(false);
    }
  }

  const placeFields = (
    <div className={`${s.subsection} ${a.chatWantedFields}`}>
      <div className={s.sectionTitle}>
        <div>
          <h3>مکان‌هایی که حتماً می‌خواهم ببینم</h3>
          <p>اختیاری؛ مکان‌ها مستقیماً از دیتابیس دریافت می‌شوند.</p>
        </div>
        <span className={s.tag}>{fa(selected.length)} انتخاب</span>
      </div>
      <ApiStatus loading={catalog.loading} error={error} retry={retry} />
      <label className={s.search}>
        <Search size={19} />
        <input
          value={query}
          onChange={(e) => Q(e.target.value)}
          placeholder="نام مکان، شهر یا دسته‌بندی"
        />
      </label>
      <div className={`${s.placeGrid} ${a.chatPlaceGrid}`}>
        <div className={s.placeList}>
          <small>مکان‌های پیشنهادی</small>
          {results.length ? (
            results.map((p) => (
              <button
                type="button"
                className={s.placeRow}
                key={p.id}
                onClick={() => W((w) => [...w, p.id])}
              >
                <Picture image={p.image} alt={p.title} />
                <span>
                  <strong>{p.title}</strong>
                  <small>
                    {p.city} · {p.kind}
                  </small>
                  <small className={s.placeHint}>{p.description}</small>
                </span>
                <Plus size={19} />
              </button>
            ))
          ) : (
            <p>
              {catalog.loading
                ? "در حال دریافت…"
                : "مکان دیگری برای این جست‌وجو پیدا نشد."}
            </p>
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
                  <small>
                    {p.city} · {p.kind}
                  </small>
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
  );
  const themeFields = (
    <div className={`${s.subsection} ${a.chatThemeFields}`}>
      <div className={s.sectionTitle}>
        <div>
          <h3>حال‌وهوای هر روز</h3>
          <p>برای هر روز یک یا چند تم انتخاب کن.</p>
        </div>
        <span className={s.tag}>{fa(days)} روز</span>
      </div>
      <ApiStatus
        loading={categories.loading}
        error={categories.error}
        retry={categories.retry}
      />
      <div className={`${s.themeGrid} ${a.chatThemeGrid}`}>
        {Array.from({ length: days }, (_, i) => (
          <div className={s.themeCard} key={i}>
            <strong>روز {fa(i + 1)}</strong>
            <div className={s.chips}>
              {themes.map((theme) => (
                <button
                  type="button"
                  key={theme}
                  aria-pressed={(preferences[i] || ["ترکیبی"]).includes(theme)}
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
  );
  const dateFields = (
    <div className={`${s.fields} ${a.chatDateFields}`}>
      <JalaliPicker label="شروع سفر" value={start} onChange={changeStart} />
      <JalaliPicker label="پایان سفر" min={start} value={end} onChange={F} />
    </div>
  );
  const chatSections = [
    <>
      <ApiStatus
        loading={provinces.loading}
        error={provinces.error}
        empty={
          provinces.data?.length === 0 ? "استانی در دیتابیس ثبت نشده است." : ""
        }
        retry={provinces.retry}
      />
      <AssistantChoices
        kind="destination"
        options={(provinces.data || []).map((p) => p.name)}
        value={city}
        onChange={chooseCity}
      />
    </>,
    dateFields,
    <AssistantChoices
      kind="people"
      options={travelTypes}
      value={type}
      onChange={T}
    />,
    <AssistantChoices
      kind="budget"
      options={budgets}
      value={budget}
      onChange={B}
    />,
    <AssistantChoices
      kind="route"
      options={["فقط داخل شهر", "شهر و اطراف آن"]}
      value={outside ? "شهر و اطراف آن" : "فقط داخل شهر"}
      onChange={(v) => chooseOutside(v === "شهر و اطراف آن")}
    />,
    placeFields,
    themeFields,
  ];
  if (id && !source.data && !plan)
    return (
      <main className="wrap page">
        <h1>دریافت برنامه سفر</h1>
        <ApiStatus
          loading={source.loading}
          error={source.error}
          retry={source.retry}
        />
        <button
          type="button"
          className="button secondary"
          onClick={() => router.push("/builder")}
        >
          ساخت برنامه تازه
        </button>
      </main>
    );
  return (
    <main
      className={`${s.studio} wrap page ${step === 1 && mode === "chat" ? a.chatPage : ""}`}
    >
      <header className={`${s.hero} ${a.pageHero}`}>
        <Picture image="hero" />
        <div>
          <span className={s.kicker}>ره‌نگار / دفتر برنامه‌ریزی</span>
          <h1>هر روز، یک داستان تازه.</h1>
          <p>مقصدت را انتخاب کن؛ مسیر دلخواهت را خودت بساز.</p>
        </div>
        <Compass size={48} strokeWidth={1} />
      </header>
      <nav className={`${s.steps} ${a.pageSteps}`} aria-label="مراحل ساخت پلن">
        <button
          type="button"
          disabled={generating || saving}
          className={step === 1 ? s.stepOn : ""}
          onClick={() => stepTo(1)}
        >
          <b>۰۱</b> مشخصات سفر
        </button>
        <span />
        <button
          type="button"
          disabled={!plan || generating || saving}
          className={step === 2 ? s.stepOn : ""}
          onClick={() => stepTo(2)}
        >
          <b>۰۲</b> برنامه روزانه
        </button>
      </nav>
      {step === 1 ? (
        <form
          className={`${s.formCard} ${mode === "chat" ? a.chatForm : ""}`}
          onSubmit={(e) => {
            e.preventDefault();
            if (mode === "manual" || chatStep === 7) generate();
          }}
        >
          <div className={a.modeSwitch}>
            <button
              type="button"
              disabled={generating}
              aria-pressed={mode === "chat"}
              onClick={() => setMode("chat")}
            >
              <Sparkles size={18} /> همسفر
            </button>
            <button
              type="button"
              disabled={generating}
              aria-pressed={mode === "manual"}
              onClick={() => setMode("manual")}
            >
              <Compass size={18} /> فرم دستی
            </button>
          </div>
          {mode === "chat" ? (
            <TravelAssistant
              step={chatStep}
              setStep={setChatStep}
              sections={chatSections}
              city={city || "هنوز انتخاب نشده"}
              capital={capital?.name || "مرکز استان"}
              days={days}
              dateText={`${formatDate(start)} تا ${formatDate(end)}`}
              type={type}
              budget={budget}
              outside={outside}
              wanted={selected.map((p) => p.title)}
              dayThemes={Array.from({ length: days }, (_, i) =>
                (preferences[i] || ["ترکیبی"]).join("، "),
              )}
              dateValid={dateValid}
              destinationValid={!!province}
              loading={loading}
              error={error}
              available={!!pool.length}
              generating={generating}
              skipWanted={() => {
                W([]);
                Q("");
              }}
              generationBlock={generationBlock}
              generationError={generationError}
              onGenerate={generate}
              onRetry={retry}
            />
          ) : (
            <>
              <div className={s.sectionTitle}>
                <div>
                  <small>TRIP PREFERENCES</small>
                  <h2>سفر تو از اینجا شروع می‌شود</h2>
                </div>
                <Compass size={30} />
              </div>
              <ApiStatus
                loading={provinces.loading}
                error={provinces.error}
                retry={provinces.retry}
              />
              <div className={s.fields}>
                <label>
                  <span>
                    <MapPin size={17} /> استان مقصد
                  </span>
                  <select
                    value={city}
                    onChange={(e) => chooseCity(e.target.value)}
                  >
                    <option value="" disabled>
                      انتخاب استان
                    </option>
                    <Options
                      values={(provinces.data || []).map((p) => p.name)}
                    />
                  </select>
                </label>
                <label>
                  <span>
                    <Users size={17} /> نوع سفر
                  </span>
                  <select value={type} onChange={(e) => T(e.target.value)}>
                    <Options values={travelTypes} />
                  </select>
                </label>
                <label>
                  <span>
                    <Wallet size={17} /> سطح مالی
                  </span>
                  <select value={budget} onChange={(e) => B(e.target.value)}>
                    <Options values={budgets} />
                  </select>
                </label>
                <div>
                  <strong>امکان خروج از مرکز استان</strong>
                  <div className={s.segment}>
                    <button
                      type="button"
                      aria-pressed={!outside}
                      onClick={() => chooseOutside(false)}
                    >
                      خیر
                    </button>
                    <button
                      type="button"
                      aria-pressed={outside}
                      onClick={() => chooseOutside(true)}
                    >
                      بله
                    </button>
                  </div>
                </div>
              </div>
              {dateFields}
              {placeFields}
              {themeFields}
              {(generationBlock || generationError) && (
                <p className={s.warning} role="status">
                  {generationError || generationBlock}
                </p>
              )}
              <div className={s.bottom}>
                <button className={s.primary} disabled={generating || loading}>
                  <Sparkles size={20} />
                  {generating ? "در حال ساخت…" : "ساخت برنامه سفر"}
                  <ArrowLeft size={18} />
                </button>
              </div>
            </>
          )}
        </form>
      ) : (
        plan && (
          <section ref={preview} className={s.preview}>
            <div className={s.sectionTitle}>
              <div>
                <small>YOUR PERSONAL ITINERARY</small>
                <h2>{plan.title}</h2>
                <p>
                  {fa(plan.days)} روز · {plan.type} · {plan.budget} ·{" "}
                  {formatDate(plan.start)} تا {formatDate(plan.end)}
                </p>
              </div>
              <button
                className={s.secondary}
                disabled={saving}
                onClick={() => stepTo(1)}
              >
                بازگشت به مشخصات
              </button>
            </div>
            {(plan.warnings || []).map((w) => (
              <p key={w} className={s.warning}>
                {w}
              </p>
            ))}
            {(plan.missingWanted || []).length > 0 && (
              <p className={s.warning}>
                برخی مکان‌های ضروری در برنامه جا نشده‌اند:{" "}
                {plan.missingWanted!.map((x) => x.title).join("، ")}
              </p>
            )}
            <div className={s.formCard}>
              <div className={s.sectionTitle}>
                <div>
                  <h3>تاریخ پیشنهادی سفر</h3>
                  <p>برای حفظ فعالیت‌های همین پلن، تاریخ شروع را انتخاب کن.</p>
                </div>
              </div>
              <div className={s.fields}>
                <JalaliPicker
                  label="شروع سفر"
                  value={plan.start || start}
                  onChange={(v) => {
                    const range = dateRangeFromStart(v, plan.days);
                    S(range.start);
                    F(range.end);
                    editPlan({ ...plan, ...range });
                  }}
                />
                <div className={s.dateSummary}>
                  <span>پایان سفر (خودکار)</span>
                  <p>{formatDate(plan.end || end)}</p>
                </div>
              </div>
            </div>
            <ApiStatus
              loading={catalog.loading || extraPlaces.loading}
              error={catalog.error || extraPlaces.error}
              retry={() => {
                catalog.retry();
                extraPlaces.retry();
              }}
            />
            <fieldset
              disabled={saving}
              style={{ border: 0, padding: 0, minWidth: 0, margin: 0 }}
            >
              <ActivityEditor
                plan={plan}
                onChange={editPlan}
                catalog={previewCatalog}
                themeOptions={themes}
              />
            </fieldset>
            <p className={s.hint}>
              تولید و اعتبارسنجی نهایی توسط بک‌اند انجام می‌شود؛ پیش‌نمایش فقط
              در حافظه موقت رابط کاربری است. ذخیره دوباره پس از ویرایش، نسخه
              جدیدی ایجاد می‌کند.
            </p>
            <div className={s.bottom}>
              <button
                className={s.secondary}
                disabled={saving || !!plan.savedId}
                onClick={() => save(false)}
              >
                {saving
                  ? "در حال ذخیره…"
                  : plan.savedId
                    ? "ذخیره شده در سرور"
                    : "ذخیره پلن"}
              </button>
              <button
                className={s.secondary}
                onClick={() => router.push("/panel/plancards")}
              >
                دفتر مسیرهای من
              </button>
              <button
                className={s.primary}
                disabled={saving}
                onClick={() => save(true)}
              >
                <Check size={19} /> تأیید و شروع سفر
              </button>
            </div>
          </section>
        )
      )}
    </main>
  );
}
