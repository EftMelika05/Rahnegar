"use client";
import { createStoryFromTrip } from "@/lib/travelogues-api";
import { digits } from "@/lib/jalali";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  Camera,
  CheckCircle2,
  Compass,
  MapPin,
  Star,
  Wallet,
} from "lucide-react";
import { fa, places } from "@/lib/data";
import { useStore, type Trip } from "@/lib/state";
import { Action, Empty, Picture } from "@/components/ui";
import { count, date, percent } from "./helpers";
import { visitedPlaceIds } from "@/lib/tripFlow";
import s from "./TripRecap.module.css";
import { getExecution, getExecutionExpenses } from "@/lib/executions-api";
import { getPlanFromServer } from "@/lib/plans-api";
export function stats(t: Trip) {
  const activities = t.plan.activities;
  const ratings = Object.values(
    (t as Trip & { ratings?: Record<string, number> }).ratings || {},
  ).filter((x) => Number.isFinite(x) && x >= 1 && x <= 5);
  return {
    spent: (t.expenses || []).reduce((a, e) => a + e.amount, 0),
    visited: visitedPlaceIds(t).length,
    memories: activities.filter((a) => {
      const m = t.memories?.[a.id];
      return !!(m?.text?.trim() || m?.photo);
    }).length,
    avg: ratings.length
      ? ratings.reduce((a, b) => a + b, 0) / ratings.length
      : null,
    progress: percent(t),
  };
}

export function TripRecap({ runId }: { runId: string }) {
  const { data, ready, acceptServerData, notice } = useStore();
  const [tab, T] = useState("روزهای سفر");
  const [loading, setLoading] = useState(false);

  const t =
    data.history.find((x) => x.id === runId) ||
    (data.active?.id === runId ? data.active : null);

  useEffect(() => {
    if (!ready || !data.user) return;

    let cancelled = false;

    async function loadTrip() {
      setLoading(true);

      try {
        const [execution, expensesResult] = await Promise.all([
          getExecution(runId),
          getExecutionExpenses(runId),
        ]);

        const plan = await getPlanFromServer(execution.planCardId);

        const items = execution.days.flatMap((day) =>
          day.items.map((item) => ({
            ...item,
            dayNumber: day.dayNumber,
          })),
        );

        const activities = plan.activities.map((activity) => {
          const item = items.find(
            (x) => String(x.activityId) === String(activity.id),
          );

          return item ? { ...activity, executionItemId: item.id } : activity;
        });

        const memories: NonNullable<Trip["memories"]> = {};
        const ratings: Record<string, number> = {};

        items.forEach((item) => {
          if (
            item.activityId &&
            item.rating !== null &&
            item.rating !== undefined &&
            Number.isFinite(Number(item.rating)) &&
            Number(item.rating) >= 1 &&
            Number(item.rating) <= 5
          ) {
            ratings[String(item.activityId)] = Number(item.rating);
          }
        });

        items.forEach((item) => {
          if (item.activityId && item.memory) {
            memories[String(item.activityId)] = {
              text: item.memory.text,
              photo: item.memory.mediaUrl || undefined,
            };
          }
        });

        const expenses: NonNullable<Trip["expenses"]> =
          expensesResult.expenses.map((expense) => {
            const activity = activities.find(
              (a) =>
                String(a.executionItemId) === String(expense.executionItemId),
            );

            return {
              id: String(expense.id),
              title: expense.title,
              amount: Number(expense.amount),
              category: expense.category,
              activityId: activity?.id,
              day: expense.dayNumber,
              createdAt: expense.createdAt || new Date().toISOString(),
            };
          });

        const trip: Trip & { ratings: Record<string, number> } = {
          id: execution.id,
          plan: { ...plan, activities },
          done: items
            .filter((item) => item.status === "completed")
            .map((item) => String(item.activityId))
            .filter((id) => id !== "null"),
          skipped: items
            .filter((item) => item.status === "skipped")
            .map((item) => String(item.activityId))
            .filter((id) => id !== "null"),
          currentDay: execution.currentDay,
          started: execution.startDate,
          finished: execution.updatedAt?.slice(0, 10) || execution.endDate,
          memories,
          expenses,
          ratings,
        };

        if (!cancelled) {
          acceptServerData((prev) => ({
            ...prev,
            history: [
              trip,
              ...prev.history.filter((x) => String(x.id) !== String(trip.id)),
            ],
          }));
        }
      } catch (error) {
        if (!cancelled) {
          notice(
            error instanceof Error
              ? error.message
              : "دریافت جزئیات سفر ناموفق بود.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadTrip();

    return () => {
      cancelled = true;
    };
  }, [runId, ready, data.user, acceptServerData, notice]);

  if (!ready || loading) {
    return (
      <div className="wrap page">
        <Empty>در حال دریافت اطلاعات سفر…</Empty>
      </div>
    );
  }

  if (!t) {
    return (
      <div className="wrap page">
        <Empty>
          این سفر در سوابق شما پیدا نشد.
          <Action href="/history">بازگشت به سوابق</Action>
        </Empty>
      </div>
    );
  }
  const visited = visitedPlaceIds(t);
  const m = stats(t),
    story = [...data.published, ...data.drafts].find((x) => x.trip === t.id),
    expenses = t.expenses || [],
    daily = Array.from({ length: t.plan.days }, (_, i) =>
      expenses.filter((e) => e.day === i + 1).reduce((a, e) => a + e.amount, 0),
    ),
    max = Math.max(1, ...daily),
    categories = [...new Set(expenses.map((e) => e.category))];
  return (
    <main className={`${s.root} wrap page`} dir="rtl">
      <Action href="/history" secondary>
        بازگشت به سوابق سفر
      </Action>
      <header className={s.hero}>
        <Picture image={t.plan.image} />
        <div>
          <span className={s.eyebrow}>ره‌نگار / دفتر سفر</span>
          <h1>{t.finished ? "خاطره‌ای از " + t.plan.city : t.plan.title}</h1>
          <p>
            {t.plan.title} · {date(t.started)}{" "}
            {t.finished ? " تا " + date(t.finished) : ""}
          </p>
          <span className={s.pill}>
            {t.finished ? "سفر پایان یافته" : "در حال اجرا"}
          </span>
        </div>
      </header>
      <section className={s.metrics}>
        <article className={s.dark}>
          <Compass />
          <span>پیشرفت سفر</span>
          <svg
            viewBox="0 0 120 120"
            className={s.ring}
            role="img"
            aria-label={`${m.progress} درصد`}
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
              strokeDasharray={`${(295.31 * m.progress) / 100} 295.31`}
              transform="rotate(-90 60 60)"
              strokeLinecap="round"
            />
            <text x="60" y="66" textAnchor="middle" fill="white" fontSize="24">
              {fa(m.progress)}٪
            </text>
          </svg>
          <small>
            {fa(count(t))} انجام‌شده ·{" "}
            {fa(
              t.plan.activities.filter((a) => t.skipped?.includes(a.id)).length,
            )}{" "}
            صرف‌نظر
          </small>
        </article>
        <article>
          <Wallet />
          <span>مخارج واقعی</span>
          <strong>{fa(m.spent)}</strong>
          <small>تومان · {fa(expenses.length)} پرداخت</small>
        </article>
        <article className={s.sand}>
          <Star />
          <span>رضایت شخصی</span>
          <strong>
            {m.avg === null ? "—" : fa(Math.round(m.avg * 10) / 10) + " از ۵"}
          </strong>
          <small>
            {m.avg === null ? "امتیازی ثبت نشده" : "میانگین امتیاز فعالیت‌ها"}
          </small>
        </article>
        <article className={s.visitedMetric}>
          <MapPin />
          <span>مکان‌های بازدیدشده</span>
          <strong>{fa(m.visited)}</strong>
          <small>{fa(m.memories)} خاطره ثبت‌شده</small>
          <button
            type="button"
            className={s.visitedButton}
            aria-pressed={tab === "مکان‌های بازدیدشده"}
            onClick={() => {
              T("مکان‌های بازدیدشده");
              requestAnimationFrame(() =>
                document
                  .getElementById("visited-places")
                  ?.scrollIntoView({ behavior: "smooth", block: "start" }),
              );
            }}
          >
            مشاهده مکان‌ها <ArrowLeft size={16} />
          </button>
        </article>
      </section>
      <nav className={s.tabs}>
        {["روزهای سفر", "دفتر مخارج", "خاطرات", "مکان‌های بازدیدشده"].map(
          (x) => (
            <button key={x} aria-pressed={tab === x} onClick={() => T(x)}>
              {x}
            </button>
          ),
        )}
      </nav>
      {tab === "روزهای سفر" && (
        <section className={s.days}>
          {Array.from({ length: t.plan.days }, (_, i) => {
            const day = i + 1,
              list = t.plan.activities.filter((a) => a.day === day),
              cover =
                places.find((p) => p.id === list.find((a) => a.place)?.place)
                  ?.image || t.plan.image;
            return (
              <article className={s.day} key={day}>
                <Picture image={cover} />
                <div className={s.dayBody}>
                  <h2>روز {fa(day)}</h2>
                  <p>
                    {(t.plan.dayThemes?.[i] || []).join(" · ") || "برنامه گردش"}
                  </p>
                  {list.length ? (
                    list.map((a) => (
                      <div key={a.id} className={s.activity}>
                        <span>
                          {t.done.includes(a.id) ? (
                            <CheckCircle2 size={19} />
                          ) : (
                            <CalendarDays size={19} />
                          )}
                        </span>
                        <div>
                          <strong>{a.title}</strong>
                          <small>
                            {digits(a.time)}
                            {a.endTime ? " – " + digits(a.endTime) : ""}
                          </small>
                        </div>
                        <small>
                          {t.done.includes(a.id)
                            ? "انجام شد"
                            : t.skipped?.includes(a.id)
                              ? "صرف‌نظر شد"
                              : "انجام نشده"}
                        </small>
                      </div>
                    ))
                  ) : (
                    <p>فعالیتی ثبت نشده.</p>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}
      {tab === "مکان‌های بازدیدشده" && (
        <section id="visited-places" className={s.panel}>
          <h2>مکان‌هایی که بازدید کردی</h2>
          {visited.length ? (
            <div className={s.visitedGrid}>
              {visited.map((id) => {
                const p = places.find((x) => x.id === id);
                const activity = t.plan.activities.find(
                  (a) => a.place === id && t.done.includes(a.id),
                );
                return (
                  <article key={id} className={s.visitedCard}>
                    {p && <Picture image={p.image} alt={p.title} />}
                    <div>
                      <strong>{p?.title || activity?.title || "مکان"}</strong>
                      <small>
                        {p?.city}
                        {activity ? " · روز " + fa(activity.day) : ""}
                      </small>
                      {p && (
                        <Action
                          secondary
                          href={"/places/" + encodeURIComponent(id)}
                        >
                          جزئیات مکان
                        </Action>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <Empty>هنوز مکانی به‌عنوان بازدیدشده ثبت نشده است.</Empty>
          )}
        </section>
      )}
      {tab === "دفتر مخارج" && (
        <section className={s.panel}>
          <h2>گزارش مخارج واقعی</h2>
          {expenses.length ? (
            <>
              <div className={s.chart}>
                {daily.map((v, i) => (
                  <div key={i}>
                    <span style={{ height: `${(v / max) * 100}%` }} />
                    <small>روز {fa(i + 1)}</small>
                    <small>{fa(v)}</small>
                  </div>
                ))}
              </div>
              <div className={s.categories}>
                {categories.map((c) => (
                  <div key={c}>
                    <span>{c}</span>
                    <strong>
                      {fa(
                        expenses
                          .filter((e) => e.category === c)
                          .reduce((a, e) => a + e.amount, 0),
                      )}{" "}
                      تومان
                    </strong>
                  </div>
                ))}
              </div>
              {expenses.map((e) => (
                <div key={e.id} className={s.activity}>
                  <Wallet size={19} />
                  <div>
                    <strong>{e.title}</strong>
                    <small>
                      {e.category} ·{" "}
                      {e.day ? "روز " + fa(e.day) : "بدون روز مشخص"}
                    </small>
                  </div>
                  <strong>{fa(e.amount)} تومان</strong>
                </div>
              ))}
            </>
          ) : (
            <Empty>هزینه‌ای ثبت نشده است.</Empty>
          )}
        </section>
      )}
      {tab === "خاطرات" && (
        <section className={s.journal}>
          {t.plan.activities
            .filter(
              (a) =>
                t.memories?.[a.id]?.text?.trim() || t.memories?.[a.id]?.photo,
            )
            .map((a) => {
              const memory = t.memories![a.id];
              return (
                <article className={s.panel} key={a.id}>
                  {memory.photo && (
                    <img
                      className={s.memoryImage}
                      src={memory.photo}
                      alt={a.title}
                    />
                  )}
                  <small>روز {fa(a.day)}</small>
                  <h3>{a.title}</h3>
                  <p className={s.memoryText}>{memory.text}</p>
                </article>
              );
            })}
          {!m.memories && <Empty>هنوز خاطره‌ای ثبت نشده است.</Empty>}
        </section>
      )}
      <footer className={s.cta}>
        <BookOpen size={36} />
        <div>
          <h2>
            {t.finished ? "داستان این سفر را روایت کن" : "سفر هنوز ادامه دارد"}
          </h2>
          <p>
            {t.finished
              ? "خاطراتت خصوصی می‌مانند تا خودت انتشار را انتخاب کنی."
              : "برای ثبت تجربه‌های تازه به داشبورد برگرد."}
          </p>
        </div>
        {(!t.finished || story) && (
          <Action
            href={
              !t.finished
                ? "/active-trip"
                : story?.status === "published"
                  ? "/travelogues/" + story.id
                  : story
                    ? "/travelogues/edit?id=" + encodeURIComponent(story.id)
                    : "/profile?tab=stories"
            }
          >
            {!t.finished
              ? "ادامه سفر"
              : story?.status === "published"
                ? "مشاهده سفرنامه"
                : story
                  ? "ویرایش پیش‌نویس"
                  : "سفرنامه‌های من"}{" "}
            <ArrowLeft size={16} />
          </Action>
        )}
        {t.finished && !story && (
          <button
            type="button"
            className="button"
            onClick={() =>
              createStoryFromTrip(t.id)
                .then((draft) => {
                  window.location.assign("/travelogues/edit?id=" + encodeURIComponent(draft.id));
                })
                .catch((e) => notice(e instanceof Error ? e.message : "ساخت سفرنامه ناموفق بود."))
            }
          >
            ساخت سفرنامه از این سفر
          </button>
        )}
      </footer>
    </main>
  );
}
