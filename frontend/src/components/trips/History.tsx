
"use client";

import {
  CalendarDays,
  MapPin,
  Camera,
  Wallet,
  ArrowLeft,
  Ban
} from "lucide-react";
import { useEffect, useState } from "react";
import { fa } from "@/lib/data";
import { useStore, type Trip } from "@/lib/state";
import { Action, Empty, Picture } from "@/components/ui";
import { date } from "./helpers";
import { stats } from "./TripRecap";
import {
  getMyExecutions,
  getExecution,
  getExecutionExpenses,
  cancelExecution,
} from "@/lib/executions-api";
import { getPlanFromServer } from "@/lib/plans-api";
import s from "./TripRecap.module.css";

export function History() {
  const { data, ready, acceptServerData, notice } = useStore();
  const [filter, F] = useState("همه");
  const [query, Q] = useState("");
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  async function handleCancelTrip(trip: Trip) {
    if (cancellingId) return;

    const confirmed = window.confirm(
      `سفر «${trip.plan.title}» لغو شود؟ اطلاعات و سوابق آن در دیتابیس باقی می‌ماند.`,
    );

    if (!confirmed) return;

    try {
      setCancellingId(String(trip.id));

      await cancelExecution(String(trip.id));

      acceptServerData((prev) => ({
        ...prev,
        active: prev.active?.id === trip.id ? null : prev.active,
      }));

      notice("سفر با موفقیت لغو شد.");
    } catch (error) {
      notice(error instanceof Error ? error.message : "لغو سفر ناموفق بود.");
    } finally {
      setCancellingId(null);
    }
  }

  useEffect(() => {
    console.log("History state:", {
    ready,
    user: data.user,
  });

    if (!ready || !data.user) return;

    let cancelled = false;

    async function loadHistory() {
      try {
        const summaries = await getMyExecutions("completed");

        const trips: Trip[] = await Promise.all(
          summaries.map(async (summary): Promise<Trip> => {
            const [execution, plan, expensesResult] = await Promise.all([
              getExecution(summary.id),
              getPlanFromServer(summary.planCardId),
              getExecutionExpenses(summary.id),
            ]);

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

              return item
                ? { ...activity, executionItemId: item.id }
                : activity;
            });

            const memories: NonNullable<Trip["memories"]> = {};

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
                    String(a.executionItemId) ===
                    String(expense.executionItemId),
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

            return {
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
              finished:
                execution.updatedAt?.slice(0, 10) || execution.endDate,
              memories,
              expenses,
            };
          }),
        );

        if (!cancelled) {
          acceptServerData((prev) => ({
            ...prev,
            history: trips,
          }));
        }
      } catch (error) {
        if (!cancelled) {
          notice(
            error instanceof Error
              ? error.message
              : "دریافت تاریخچه سفرها ناموفق بود.",
          );
        }
      }
    }

    loadHistory();

    return () => {
      cancelled = true;
    };
  }, [ready, data.user, acceptServerData, notice]);

  const all = [
    ...(data.active ? [data.active] : []),
    ...data.history.filter((t) => t.id !== data.active?.id),
  ];

  const list = all.filter(
    (t) =>
      (filter === "همه" ||
        (filter === "پایان یافته" ? !!t.finished : !t.finished)) &&
      `${t.plan.title} ${t.plan.city}`.includes(query.trim()),
  );

  return (
    <main dir="rtl" className={`${s.root} wrap page`}>
      <header className={s.hero}>
        <Picture image="masal" />
        <div>
          <span className={s.eyebrow}>ره‌نگار / مسیرهای من</span>
          <h1>رد پای سفرهای من</h1>
          <p>هر مسیر، تجربه‌ای که برای همیشه همراه تو می‌ماند.</p>
          <Action href="/builder">ساخت سفر تازه</Action>{" "}
          <Action href="/panel/plancards" secondary>
            دفتر مسیرهای من
          </Action>
        </div>
      </header>
      <section className={s.historyStats}>
        <article>
          <strong>{fa(all.length)}</strong>
          <span>همه سفرها</span>
        </article>
        <article>
          <strong>{fa(all.filter((t) => t.finished).length)}</strong>
          <span>سفرهای پایان یافته</span>
        </article>
        <article>
          <strong>{fa(all.reduce((a, t) => a + stats(t).memories, 0))}</strong>
          <span>خاطرات ثبت‌شده</span>
        </article>
      </section>
      <div className={s.filters}>
        <nav className={s.tabs}>
          {["همه", "پایان یافته", "در حال اجرا"].map((x) => (
            <button key={x} onClick={() => F(x)} aria-pressed={filter === x}>
              {x}
            </button>
          ))}
        </nav>
        <input
          aria-label="جست‌وجوی سفرها"
          placeholder="جست‌وجوی مقصد یا عنوان…"
          value={query}
          onChange={(e) => Q(e.target.value)}
        />
      </div>
      {!ready ? (
        <Empty>در حال بارگذاری…</Empty>
      ) : !list.length ? (
        <Empty>سفری در این بخش پیدا نشد.</Empty>
      ) : (
        <section className={s.historyGrid}>
          {list.map((t) => {
            const m = stats(t);
            return (
              <article className={s.historyCard} key={t.id}>
                <div className={s.cover}>
                  <Picture image={t.plan.image} />
                  <span className={s.pill}>
                    {t.finished ? "پایان یافته" : "در حال اجرا"}
                  </span>
                </div>
                <div className={s.dayBody}>
                  <small>
                    <MapPin size={14} /> {t.plan.city} · {fa(t.plan.days)} روز
                  </small>
                  <h2>{t.plan.title}</h2>
                  <p>
                    <CalendarDays size={15} /> {date(t.started)}
                    {t.finished ? " تا " + date(t.finished) : ""}
                  </p>
                  <div className={s.progress}>
                    <span style={{ width: `${m.progress}%` }} />
                  </div>
                  <small>{fa(m.progress)}٪ پیشرفت</small>
                  <div className={s.cardFacts}>
                    <span>
                      <Camera size={16} /> {fa(m.memories)} خاطره
                    </span>
                    <span>
                      <Wallet size={16} /> {fa(m.spent)} تومان
                    </span>
                  </div>
                  <Action
                    href={
                      t.finished
                        ? "/panel/runs/" + encodeURIComponent(t.id)
                        : "/active-trip"
                    }
                  >
                    {t.finished ? "جزئیات سفر" : "ادامه سفر"}{" "}
                    <ArrowLeft size={16} />
                  </Action>
                  {!t.finished && data.active?.id === t.id && (
                    <button
                      type="button"
                      className={s.cancelButton}
                      onClick={() => handleCancelTrip(t)}
                      disabled={cancellingId === String(t.id)}
                    >
                      <Ban size={16} />
                      {cancellingId === String(t.id)
                        ? "در حال لغو..."
                        : "لغو سفر"}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}

  
