"use client";
import { digits } from "@/lib/jalali";
import { formatAmountInput, parseAmountInput } from "@/lib/amount";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  Clock3,
  Compass,
  ImagePlus,
  MapPin,
  Pencil,
  Plus,
  Star,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { fa, places, type Plan } from "@/lib/data";
import { useStore, put, uid, type Trip } from "@/lib/state";
import { JourneyMap } from "./JourneyMap";
import { money, validSchedule, normalizeMeals } from "@/lib/planner";
import { Action, Empty, Heading, Picture } from "@/components/ui";
import { ActivityEditor } from "./ActivityEditor";
import { date, percent, valid } from "./helpers";
import {
  currentDay,
  dayResolved,
  terminal,
  setActivity,
  advance,
  allResolved,
  resolvedCount,
  completeTrip,
} from "@/lib/tripFlow";
import s from "./TripStudio.module.css";
const categories = ["خوراک", "حمل‌ونقل", "اقامت", "خرید", "بازدید", "سایر"];
async function readJson<T>(response: Response, endpoint: string): Promise<T> {
  const text = await response.text();
  let body: any;

  try {
    body = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`پاسخ معتبر از ${endpoint} دریافت نشد.`);
  }

  if (!response.ok) {
    throw new Error(
      body?.message || `درخواست ناموفق بود (HTTP ${response.status}).`,
    );
  }

  return body as T;
}

async function csrfToken() {
  const endpoint = "/backend-api/accounts/csrf/";

  const response = await fetch(endpoint, {
    credentials: "include",
    headers: { Accept: "application/json" },
  });

  const result = await readJson<{ csrfToken?: string }>(response, endpoint);

  if (!result.csrfToken) {
    throw new Error("دریافت CSRF Token ناموفق بود.");
  }

  return result.csrfToken;
}
type RatedTrip = Trip & { ratings?: Record<string, number> };
type Expense = NonNullable<Trip["expenses"]>[number];
export function Active() {
  const { data, ready, update, acceptServerData, notice } = useStore(),
    router = useRouter();
  const [edit, E] = useState<Plan | null>(null),
    [tab, T] = useState("برنامه روزانه"),
    [selected, D] = useState<number | null>(null),
    [focus, Focus] = useState<string | null>(null),
    [expenseDay, ExpenseDay] = useState<number | null>(null),
    [expenseEdit, ExpenseEdit] = useState<Expense | null>(null);
  const t = data.active as RatedTrip | null;
  if (!t)
    return (
      <div className="wrap page">
        <Heading title="سفر در حال اجرا" />
        <Empty>
          {ready ? (
            <Action href="/builder">ساخت برنامه سفر</Action>
          ) : (
            "در حال بارگذاری…"
          )}
        </Empty>
      </div>
    );
  const current = currentDay(t),
    day = selected ?? current,
    spent = (t.expenses || []).reduce((sum, e) => sum + e.amount, 0),
    progress = percent(t),
    ratings = Object.values(t.ratings || {}),
    avg = ratings.length
      ? ratings.reduce((a, b) => a + b, 0) / ratings.length
      : 0;
  const list = t.plan.activities.filter((a) => a.day === day),
    todayList = t.plan.activities.filter((a) => a.day === current),
    currentActivity =
      list.find((a) => !terminal(t, a.id)) || list[list.length - 1],
    chosen = list.find((a) => a.id === focus) || currentActivity,
    m = chosen ? t.memories?.[chosen.id] : undefined,
    memories = Object.values(t.memories || {}).filter(
      (x) => x.text.trim() || x.photo,
    ),
    photos = memories.filter((x) => x.photo).slice(0, 3),
    expenseDayValue = expenseDay ?? expenseEdit?.day ?? current;
  const patch = (fn: (x: RatedTrip) => RatedTrip) =>
    update((d) =>
      d.active?.id === t.id ? { ...d, active: fn(d.active as RatedTrip) } : d,
    );
  async function updateActivityStatus(
    activityId: string,
    status: "completed" | "skipped" | "pending",
  ) {
    try {
      let executionId = t.id;
      let activity = t.plan.activities.find((a) => a.id === activityId);

      // اگر شناسه اجرای فعالیت موجود نیست، اطلاعات اجرای فعال را از بک‌اند بگیر.
      if (!activity?.executionItemId || !/^\d+$/.test(String(t.id))) {
        const activeEndpoint = "/backend-api/executions/active/";

        const activeResponse = await fetch(activeEndpoint, {
          credentials: "include",
          headers: { Accept: "application/json" },
        });

        const activeResult = await readJson<any>(
          activeResponse,
          activeEndpoint,
        );

        const payload = activeResult.data ?? activeResult;
        const execution = payload.execution ?? payload;
        const days = payload.days ?? execution.days ?? [];

        executionId = String(execution.id ?? payload.id ?? "");

        if (!executionId || !/^\d+$/.test(executionId)) {
          throw new Error("شناسه اجرای سفر از بک‌اند دریافت نشد.");
        }

        // شناسه فعالیت‌های پلن را به شناسه فعالیت‌های اجرای سفر متصل کن.
        const executionItems = days.flatMap((day: any) =>
          (day.items || []).map((item: any) => ({
            ...item,
            dayNumber: day.dayNumber,
            executionDayId: day.id,
          })),
        );

        const updatedActivities = t.plan.activities.map((planActivity) => {
          const executionItem = executionItems.find(
            (item: any) => String(item.activityId) === String(planActivity.id),
          );

          return executionItem
            ? {
                ...planActivity,
                executionItemId: String(executionItem.id),
              }
            : planActivity;
        });

        activity = updatedActivities.find((a) => a.id === activityId);

        if (!activity?.executionItemId) {
          throw new Error(
            "این فعالیت در اجرای سفر پیدا نشد. احتمالاً شناسه فعالیت پلن با بک‌اند مطابقت ندارد.",
          );
        }

        // شناسه واقعی سفر و فعالیت‌ها را در Store به‌روزرسانی کن.
        acceptServerData((d) => {
          if (!d.active) return d;

          return {
            ...d,
            active: {
              ...d.active,
              id: executionId,
              plan: {
                ...d.active.plan,
                activities: updatedActivities,
              },
              currentDay: Number(
                execution.currentDay || d.active.currentDay || 1,
              ),
            },
          };
        });
      }

      const token = await csrfToken();

      const endpoint =
        `/backend-api/executions/${encodeURIComponent(executionId)}` +
        `/items/${encodeURIComponent(activity.executionItemId)}/`;

      const response = await fetch(endpoint, {
        method: "PATCH",
        credentials: "include",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "X-CSRFToken": token,
        },
        body: JSON.stringify({ status }),
      });

      const result = await readJson<any>(response, endpoint);

      if (result.success === false) {
        throw new Error(result.message || "تغییر وضعیت فعالیت ناموفق بود.");
      }

      // وضعیت را در رابط کاربری هم به‌روزرسانی کن.
      acceptServerData((d) => {
        if (!d.active) return d;

        return {
          ...d,
          active: {
            ...setActivity(
              d.active as RatedTrip,
              activityId,
              status === "completed"
                ? "done"
                : status === "skipped"
                  ? "skipped"
                  : "pending",
            ),
            id: executionId,
            plan: {
              ...d.active.plan,
              activities: d.active.plan.activities.map((a) =>
                a.id === activityId
                  ? {
                      ...a,
                      executionItemId: activity!.executionItemId,
                    }
                  : a,
              ),
            },
          },
        };
      });
    } catch (error) {
      notice(
        error instanceof Error
          ? error.message
          : "ذخیره وضعیت فعالیت ناموفق بود.",
      );
    }
  }
  function finish() {
    if (!t || current !== t.plan.days || !allResolved(t))
      return notice(
        "ابتدا روزهای سفر را کامل کن؛ فعالیت‌ها را انجام بده یا از آن‌ها صرف‌نظر کن.",
      );
    if (!window.confirm("سفر پایان یابد و پیش‌نویس خصوصی ساخته شود؟")) return;
    const result = completeTrip(t, data.user?.name || "مسافر ره‌نگار", uid);
    if (!result) return;
    update((d) =>
      d.active?.id === t.id
        ? {
            ...d,
            active: null,
            history: put(d.history, result.trip),
            drafts: [...d.drafts, ...d.published].some((x) => x.trip === t.id)
              ? d.drafts
              : put(d.drafts, result.story),
          }
        : d,
    );
    router.push("/panel/runs/" + encodeURIComponent(t.id));
  }
  function remember(id: string, text: string) {
    patch((x) => ({
      ...x,
      memories: { ...x.memories, [id]: { ...x.memories?.[id], text } },
    }));
  }
  function photo(id: string, file: File) {
    if (!file.type.startsWith("image/"))
      return notice("لطفاً یک تصویر انتخاب کن.");
    if (file.size > 300000)
      return notice("عکس کوچک‌تر از ۳۰۰ کیلوبایت انتخاب کن.");
    const reader = new FileReader();
    reader.onload = () =>
      patch((x) => ({
        ...x,
        memories: {
          ...x.memories,
          [id]: {
            text: x.memories?.[id]?.text || "",
            photo: String(reader.result),
          },
        },
      }));
    reader.readAsDataURL(file);
  }
  return (
    <main className={`${s.studio} wrap page`}>
      <header className={s.hero}>
        <Picture image={t.plan.image} />
        <div>
          <span className={s.kicker}>ره‌نگار / دفتر همراه سفر</span>
          <h1>{t.plan.title}</h1>
          <p>
            روز {fa(current)} از {fa(t.plan.days)} · شروع {date(t.started)}
          </p>
        </div>
        <Action href="/history" secondary>
          سوابق سفر
        </Action>
      </header>
      <JourneyMap trip={t} />
      <div className={s.sectionTitle}>
        <div>
          <small>دفتر سفر</small>
          <h2>سفر به روایت تو</h2>
          <p>مسیر، لحظه‌ها و مخارج واقعی در یک نگاه.</p>
        </div>
        <span className={s.live}>
          <i /> در حال سفر
        </span>
      </div>
      <section className={s.bento} aria-label="خلاصه سفر">
        <article className={`${s.metric} ${s.metricDark}`}>
          <div className={s.metricHead}>
            <span>پیشرفت سفر</span>
            <Compass size={21} />
          </div>
          <div className={s.ringWrap}>
            <svg
              viewBox="0 0 120 120"
              role="img"
              aria-label={`${progress} درصد پیشرفت`}
            >
              <circle
                cx="60"
                cy="60"
                r="47"
                fill="none"
                stroke="#656773"
                strokeWidth="9"
              />
              <circle
                cx="60"
                cy="60"
                r="47"
                fill="none"
                stroke="#E6DED0"
                strokeWidth="9"
                strokeDasharray={`${(295.31 * progress) / 100} 295.31`}
                strokeLinecap="round"
                transform="rotate(-90 60 60)"
              />
              <text
                x="60"
                y="66"
                textAnchor="middle"
                fill="white"
                fontSize="25"
                fontWeight="700"
              >
                {fa(progress)}٪
              </text>
            </svg>
            <div>
              <strong>
                {fa(
                  t.plan.activities.filter((a) => t.done.includes(a.id)).length,
                )}{" "}
                از {fa(t.plan.activities.length)}
              </strong>
              <small>
                انجام‌شده از کل ·{" "}
                {fa(
                  resolvedCount(t) -
                    t.plan.activities.filter((a) => t.done.includes(a.id))
                      .length,
                )}{" "}
                صرف‌نظر
              </small>
            </div>
          </div>
        </article>
        <article className={`${s.metric} ${s.metricLinen}`}>
          <div className={s.metricHead}>
            <span>مجموع مخارج واقعی</span>
            <Wallet size={21} />
          </div>
          <strong className={s.big}>
            {fa(spent)} <small>تومان</small>
          </strong>
          <div className={s.miniChart} aria-label="مخارج روزانه">
            {Array.from({ length: t.plan.days }, (_, i) => {
              const amount = (t.expenses || [])
                  .filter((e) => e.day === i + 1)
                  .reduce((a, b) => a + b.amount, 0),
                max = Math.max(
                  1,
                  ...Array.from({ length: t.plan.days }, (_, j) =>
                    (t.expenses || [])
                      .filter((e) => e.day === j + 1)
                      .reduce((a, b) => a + b.amount, 0),
                  ),
                );
              return (
                <div key={i} title={`روز ${fa(i + 1)}: ${money(amount)}`}>
                  <span
                    style={{
                      height: amount
                        ? `${Math.max(5, (amount / max) * 100)}%`
                        : "2px",
                    }}
                  />
                  <small>{fa(i + 1)}</small>
                </div>
              );
            })}
          </div>
          <button className={s.textButton} onClick={() => T("مدیریت مالی")}>
            دفتر هزینه‌ها <ArrowLeft size={15} />
          </button>
        </article>
        <article className={`${s.metric} ${s.metricSand}`}>
          <div className={s.metricHead}>
            <span>رضایت از تجربه‌ها</span>
            <Star size={21} />
          </div>
          <strong className={s.big}>
            {ratings.length ? fa(Math.round(avg * 10) / 10) : "—"}{" "}
            <small>از ۵</small>
          </strong>
          <div className={s.stars} aria-label="میانگین رضایت">
            {[1, 2, 3, 4, 5].map((i) => (
              <Star
                key={i}
                size={24}
                fill={
                  ratings.length && i <= Math.round(avg)
                    ? "currentColor"
                    : "none"
                }
              />
            ))}
          </div>
          <small>
            {ratings.length
              ? `بر اساس ${fa(ratings.length)} امتیاز شخصی`
              : "هنوز امتیازی ثبت نشده است."}
          </small>
        </article>
        <article className={`${s.metric} ${s.metricWhite}`}>
          <div className={s.metricHead}>
            <span>دفتر خاطرات</span>
            <Camera size={21} />
          </div>
          <strong className={s.big}>
            {fa(memories.length)} <small>خاطره</small>
          </strong>
          <div className={s.photoStrip}>
            {photos.length ? (
              photos.map((p, i) => (
                <img key={i} src={p.photo} alt="خاطره سفر" />
              ))
            ) : (
              <div>
                <ImagePlus size={29} />
                <span>لحظه‌های کوچک را ثبت کن.</span>
              </div>
            )}
          </div>
          <button className={s.textButton} onClick={() => T("برنامه روزانه")}>
            نوشتن خاطره <ArrowLeft size={15} />
          </button>
        </article>
      </section>
      <nav className={s.tabs} aria-label="بخش‌های سفر">
        {["برنامه روزانه", "مدیریت مالی"].map((x, i) => (
          <button
            key={x}
            className={tab === x ? s.tabOn : ""}
            onClick={() => {
              T(x);
              E(null);
            }}
          >
            {i === 0 ? <CalendarDays size={18} /> : <Wallet size={18} />} {x}
          </button>
        ))}
      </nav>
      {tab === "برنامه روزانه" && (
        <>
          <div className={s.dashboard}>
            <section className={s.formCard}>
              <div className={s.sectionTitle}>
                <div>
                  <h2>مسیر روزها</h2>
                  <p>
                    {fa(todayList.filter((a) => t.done.includes(a.id)).length)}{" "}
                    انجام‌شده از {fa(todayList.length)} فعالیت امروز
                    {todayList.some((a) => t.skipped?.includes(a.id))
                      ? " · " +
                        fa(
                          todayList.filter((a) => t.skipped?.includes(a.id))
                            .length,
                        ) +
                        " صرف‌نظرشده"
                      : ""}
                  </p>
                </div>
                <button
                  className={s.secondary}
                  disabled={current >= t.plan.days}
                  onClick={() =>
                    E(edit ? null : normalizeMeals(t.plan, uid, current + 1))
                  }
                >
                  {edit ? <X size={17} /> : <Pencil size={17} />}{" "}
                  {edit ? "انصراف" : "ویرایش روزهای آینده"}
                </button>
              </div>
              {edit ? (
                <>
                  <ActivityEditor
                    plan={edit}
                    minDay={current + 1}
                    onChange={E}
                  />
                  <button
                    className={s.primary}
                    onClick={() => {
                      if (
                        !valid(edit) ||
                        !validSchedule(edit, current + 1) ||
                        edit.activities.some(
                          (a) => a.endTime && a.endTime <= a.time,
                        )
                      )
                        return notice("عنوان و ساعت فعالیت‌ها را بررسی کن.");
                      patch((x) => ({
                        ...x,
                        plan: {
                          ...x.plan,
                          activities: [
                            ...x.plan.activities.filter(
                              (a) => a.day <= current,
                            ),
                            ...edit.activities.filter((a) => a.day > current),
                          ],
                          wanted: edit.wanted,
                          dayThemes: Array.from(
                            { length: x.plan.days },
                            (_, i) =>
                              i < current
                                ? x.plan.dayThemes?.[i] || [
                                    x.plan.themes?.[i] || "ترکیبی",
                                  ]
                                : edit.dayThemes?.[i] || [
                                    edit.themes?.[i] || "ترکیبی",
                                  ],
                          ),
                          themes: Array.from({ length: x.plan.days }, (_, i) =>
                            i < current
                              ? x.plan.themes?.[i] || "ترکیبی"
                              : edit.themes?.[i] || "ترکیبی",
                          ),
                        },
                      }));
                      E(null);
                      notice("تغییرات ذخیره شد.");
                    }}
                  >
                    ثبت تغییرات
                  </button>
                </>
              ) : (
                <>
                  <div className={s.dayTabs}>
                    {Array.from({ length: t.plan.days }, (_, i) => (
                      <button
                        key={i}
                        aria-pressed={day === i + 1}
                        onClick={() => {
                          D(i + 1);
                          Focus(null);
                        }}
                      >
                        <small>روز</small>
                        <b>{fa(i + 1)}</b>
                        {i + 1 === current ? (
                          <span>در حال اجرا</span>
                        ) : i + 1 < current ? (
                          <span>تکمیل</span>
                        ) : (
                          <span>آینده</span>
                        )}
                      </button>
                    ))}
                  </div>
                  <div className={s.sectionTitle}>
                    <h3>برنامه روز {fa(day)}</h3>
                    <span className={s.tag}>
                      {day > current
                        ? "آینده"
                        : day === current
                          ? "در حال اجرا"
                          : "گذشته"}
                    </span>
                  </div>
                  {day > current && (
                    <p className={s.hint}>
                      پس از تکمیل روز جاری، دکمه شروع روز بعد فعال می‌شود.
                    </p>
                  )}
                  {list.length ? (
                    list.map((a) => {
                      const p = places.find((x) => x.id === a.place),
                        done = t.done.includes(a.id),
                        skipped = !!t.skipped?.includes(a.id);
                      return (
                        <article
                          key={a.id}
                          className={`${s.runActivity} ${chosen?.id === a.id ? s.runSelected : ""} ${done ? s.runDone : ""}`}
                        >
                          <button
                            type="button"
                            className={s.runPick}
                            onClick={() => Focus(a.id)}
                          >
                            {p ? (
                              <Picture image={p.image} />
                            ) : (
                              <span className={s.runPlaceholder}>
                                <Clock3 size={22} />
                              </span>
                            )}
                            <span>
                              <small dir="ltr">
                                {digits(a.time)}
                                {a.endTime ? " – " + digits(a.endTime) : ""}
                              </small>
                              <strong>{a.title}</strong>
                              <small>{a.kind || "فعالیت"}</small>
                            </span>
                            <ChevronLeft size={18} />
                          </button>
                          <div className={s.activityActions}>
                            <button
                              type="button"
                              className={s.doneButton}
                              aria-label={
                                done
                                  ? "لغو انجام " + a.title
                                  : "ثبت انجام " + a.title
                              }
                              title={done ? "انجام شد" : "ثبت انجام فعالیت"}
                              aria-pressed={done}
                              disabled={day !== current}
                              onClick={() =>
                                updateActivityStatus(
                                  a.id,
                                  done ? "pending" : "completed",
                                )
                              }
                            >
                              <Check size={18} />
                            </button>
                            <button
                              type="button"
                              className={s.textButton}
                              disabled={day !== current}
                              aria-pressed={skipped}
                              onClick={() =>
                                updateActivityStatus(
                                  a.id,
                                  skipped ? "pending" : "skipped",
                                )
                              }
                            >
                              {skipped ? "صرف‌نظر شد" : "صرف‌نظر"}
                            </button>
                          </div>
                        </article>
                      );
                    })
                  ) : (
                    <p>فعالیتی برای این روز ثبت نشده است.</p>
                  )}
                  {day === current && dayResolved(t, current) && (
                    <div className={s.dayComplete}>
                      <CheckCircle2 size={34} />
                      <h3>روز {fa(current)} به پایان رسید!</h3>
                      <p>
                        {todayList.every((a) => t.done.includes(a.id))
                          ? "همه فعالیت‌های امروز انجام شدند!"
                          : "برنامه امروز به پایان رسید؛ " +
                            fa(
                              todayList.filter((a) => t.done.includes(a.id))
                                .length,
                            ) +
                            " فعالیت انجام شد و " +
                            fa(
                              todayList.filter((a) => t.skipped?.includes(a.id))
                                .length,
                            ) +
                            " فعالیت صرف‌نظر شد."}
                      </p>
                      {current < t.plan.days ? (
                        <button
                          className={s.primary}
                          onClick={() => {
                            patch(advance);
                            D(current + 1);
                            Focus(null);
                            E(null);
                            notice("روز بعد آغاز شد.");
                          }}
                        >
                          شروع روز {fa(current + 1)} <ArrowLeft size={18} />
                        </button>
                      ) : allResolved(t) ? (
                        <button className={s.primary} onClick={finish}>
                          پایان سفر و مشاهده خلاصه <ArrowLeft size={18} />
                        </button>
                      ) : null}
                    </div>
                  )}
                </>
              )}
            </section>
            <aside className={s.sideStack}>
              <section className={s.formCard}>
                <div className={s.sectionTitle}>
                  <div>
                    <h3>دفتر لحظه‌های من</h3>
                    <p>{chosen?.title || "فعالیتی انتخاب کن"}</p>
                  </div>
                  <BookOpen size={25} />
                </div>
                {chosen && day <= current ? (
                  <>
                    <label>
                      خاطره‌ات را بنویس
                      <textarea
                        value={m?.text || ""}
                        onChange={(e) => remember(chosen.id, e.target.value)}
                        placeholder="از این لحظه چه چیزی دوست داری به یادگار بماند؟"
                        rows={5}
                      />
                    </label>
                    <label className={s.upload}>
                      {m?.photo ? (
                        <img src={m.photo} alt="تصویر خاطره" />
                      ) : (
                        <>
                          <ImagePlus size={27} />
                          <strong>یک قاب از این لحظه</strong>
                          <small>
                            برای انتخاب عکس لمس کن · تا ۳۰۰ کیلوبایت
                          </small>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) photo(chosen.id, f);
                        }}
                      />
                    </label>
                    {m?.photo && (
                      <button
                        className={s.textButton}
                        onClick={() =>
                          patch((x) => ({
                            ...x,
                            memories: {
                              ...x.memories,
                              [chosen.id]: {
                                text: x.memories?.[chosen.id]?.text || "",
                              },
                            },
                          }))
                        }
                      >
                        <Trash2 size={15} /> حذف عکس
                      </button>
                    )}
                    <div>
                      <strong>از این تجربه چقدر راضی بودی؟</strong>
                      <div className={s.stars}>
                        {[1, 2, 3, 4, 5].map((i) => (
                          <button
                            type="button"
                            key={i}
                            aria-label={`امتیاز ${fa(i)} از ۵`}
                            data-filled={i <= (t.ratings?.[chosen.id] || 0)}
                            aria-pressed={t.ratings?.[chosen.id] === i}
                            onClick={() =>
                              patch((x) => ({
                                ...x,
                                ratings: { ...x.ratings, [chosen.id]: i },
                              }))
                            }
                          >
                            <Star
                              size={28}
                              fill={
                                i <= (t.ratings?.[chosen.id] || 0)
                                  ? "currentColor"
                                  : "none"
                              }
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                    <button
                      className={s.primary}
                      onClick={() => notice("خاطره در دفتر خصوصی ذخیره شد.")}
                    >
                      <Check size={18} /> ثبت خاطره
                    </button>
                  </>
                ) : (
                  <p>ثبت خاطرات و امتیاز برای روزهای آینده فعال نیست.</p>
                )}
              </section>
              <section className={s.finishCard}>
                <BookOpen size={30} />
                <h3>هر سفر یک داستان است.</h3>
                <p>
                  پس از پایان سفر، یک پیش‌نویس خصوصی از خاطره‌هایت ساخته می‌شود.
                </p>
                <button
                  disabled={
                    !!edit || current !== t.plan.days || !allResolved(t)
                  }
                  className={s.dayButton}
                  onClick={finish}
                >
                  پایان سفر و مشاهده خلاصه <ArrowLeft size={17} />
                </button>
              </section>
            </aside>
          </div>
        </>
      )}
      {tab === "مدیریت مالی" && (
        <div className={s.dashboard}>
          <section className={s.formCard}>
            <div className={s.sectionTitle}>
              <div>
                <h2>دفتر هزینه‌ها</h2>
                <p>فقط مخارج واقعی خودت را ثبت کن. این دفتر خصوصی است.</p>
              </div>
              <Wallet size={28} />
            </div>
            <form
              className={s.formStack}
              key={expenseEdit?.id || "new"}
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget),
                  amount = parseAmountInput(String(f.get("amount") || "")),
                  activity = t.plan.activities.find(
                    (a) => a.id === f.get("activity"),
                  );
                if (!Number.isFinite(amount) || amount <= 0)
                  return notice("مبلغ معتبر وارد کن.");
                if (activity && activity.day !== expenseDayValue)
                  return notice("روز هزینه باید با روز فعالیت یکی باشد.");
                const item = {
                  id: expenseEdit?.id || uid(),
                  title: String(f.get("title")).trim(),
                  amount,
                  category: String(f.get("category")),
                  activityId: activity?.id,
                  day: expenseDayValue,
                  createdAt: expenseEdit?.createdAt || new Date().toISOString(),
                };
                if (!item.title) return notice("شرح هزینه را وارد کن.");
                patch((x) => ({ ...x, expenses: put(x.expenses || [], item) }));
                ExpenseEdit(null);
                ExpenseDay(null);
                e.currentTarget.reset();
                notice("هزینه ثبت شد.");
              }}
            >
              <label>
                شرح هزینه
                <input
                  name="title"
                  required
                  defaultValue={expenseEdit?.title}
                />
              </label>
              <div className={s.fields}>
                <label>
                  مبلغ (تومان)
                  <input
                    name="amount"
                    type="text"
                    inputMode="numeric"
                    className={s.amountInput}
                    required
                    defaultValue={
                      expenseEdit ? formatAmountInput(expenseEdit.amount) : ""
                    }
                    onChange={(e) => {
                      e.currentTarget.value = formatAmountInput(
                        e.currentTarget.value,
                      );
                    }}
                    placeholder="1,250,000"
                  />
                </label>
                <label>
                  دسته‌بندی
                  <select name="category" defaultValue={expenseEdit?.category}>
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label>
                  روز سفر
                  <select
                    value={expenseDayValue}
                    onChange={(e) => ExpenseDay(Number(e.target.value))}
                  >
                    {Array.from({ length: current }, (_, i) => (
                      <option key={i} value={i + 1}>
                        روز {fa(i + 1)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  فعالیت مرتبط (اختیاری)
                  <select
                    key={expenseDayValue}
                    name="activity"
                    defaultValue={
                      expenseEdit && expenseEdit.day === expenseDayValue
                        ? expenseEdit.activityId || ""
                        : ""
                    }
                  >
                    <option value="">هزینه عمومی</option>
                    {t.plan.activities
                      .filter((a) => a.day === expenseDayValue)
                      .map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.title}
                        </option>
                      ))}
                  </select>
                </label>
              </div>
              <div className={s.bottom}>
                {expenseEdit && (
                  <button
                    type="button"
                    className={s.secondary}
                    onClick={() => {
                      ExpenseEdit(null);
                      ExpenseDay(null);
                    }}
                  >
                    انصراف
                  </button>
                )}
                <button className={s.primary}>
                  {expenseEdit ? <Check size={18} /> : <Plus size={18} />}{" "}
                  {expenseEdit ? "ذخیره تغییر" : "ثبت هزینه"}
                </button>
              </div>
            </form>
            <h3>مخارج ثبت‌شده</h3>
            {(t.expenses || []).length ? (
              (t.expenses || []).map((e) => (
                <article className={s.expenseRow} key={e.id}>
                  <div>
                    <strong>{e.title}</strong>
                    <small>
                      {e.category} · روز {fa(e.day || 1)}
                    </small>
                  </div>
                  <strong>{money(e.amount)}</strong>
                  <button
                    className={s.smallIcon}
                    aria-label="ویرایش هزینه"
                    onClick={() => {
                      ExpenseEdit(e);
                      ExpenseDay(e.day || current);
                    }}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    className={s.smallIcon}
                    aria-label="حذف هزینه"
                    onClick={() => {
                      if (window.confirm("این هزینه حذف شود؟"))
                        patch((x) => ({
                          ...x,
                          expenses: x.expenses?.filter((y) => y.id !== e.id),
                        }));
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </article>
              ))
            ) : (
              <p>هنوز هزینه‌ای ثبت نشده است.</p>
            )}
          </section>
          <aside className={s.sideStack}>
            <section className={s.formCard}>
              <h3>تفکیک مخارج</h3>
              <strong className={s.big}>{money(spent)}</strong>
              {categories.map((c) => {
                const amount = (t.expenses || [])
                  .filter((e) => e.category === c)
                  .reduce((sum, e) => sum + e.amount, 0);
                return (
                  <div className={s.barGroup} key={c}>
                    <div>
                      <span>{c}</span>
                      <strong>{money(amount)}</strong>
                    </div>
                    <progress max={Math.max(1, spent)} value={amount} />
                  </div>
                );
              })}
            </section>
          </aside>
        </div>
      )}
    </main>
  );
}
