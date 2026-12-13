"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bookmark,
  CalendarDays,
  Compass,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  Play,
  CheckCircle2,
} from "lucide-react";
import { fa, plans, type Plan } from "@/lib/data";
import { publicPlans } from "@/lib/planner";
import { useStore, toggle, uid } from "@/lib/state";
import { Picture } from "@/components/ui";
import s from "./PersonalPlans.module.css";
import { validSchedule } from "@/lib/planner";
import { newTrip } from "@/lib/tripFlow";
import { formatDate } from "@/lib/jalali";
export function PersonalPlans() {
  const { data, ready, update, notice } = useStore(),
    router = useRouter();
  const [tab, setTab] = useState("همه"),
    [query, setQuery] = useState(""),
    [remove, setRemove] = useState<Plan | null>(null);
  const saved = [
    ...plans,
    ...publicPlans(data.published),
    ...data.custom,
  ].filter((p) => data.saved.includes("plan:" + p.id));
  const active = data.active?.plan;
  const own = data.custom;
  const all = [
    ...new Map(
      [...own, ...saved, ...(active ? [active] : [])].map((p) => [p.id, p]),
    ).values(),
  ];
  const list = (
    tab === "پلن‌های من"
      ? own
      : tab === "ذخیره‌شده‌ها"
        ? saved
        : tab === "در حال اجرا"
          ? active
            ? [active]
            : []
          : all
  ).filter((p) => (p.title + " " + p.city).includes(query.trim()));
  function start(p: Plan) {
    if (data.active) {
      notice("ابتدا سفر فعلی را پایان بده.");
      return;
    }
    if (!validSchedule(p)) {
      notice("ابتدا در ویرایش پلن، مکان وعده‌ها و ساعت فعالیت‌ها را کامل کن.");
      return;
    }
    update((d) => ({ ...d, active: newTrip(p, uid) }));
    router.push("/active-trip");
  }
  async function removePlan() {
    if (!remove) return;
    const target = remove;
    const id = target.id;
    if (data.active?.plan.id === id) {
      notice("پلن در حال اجرا قابل حذف نیست.");
      setRemove(null);
      return;
    }
    try {
      if (target.serverId) {
        const csrfResponse = await fetch("/backend-api/accounts/csrf/", {
          method: "GET",
          credentials: "include",
        });
        const csrfData = await csrfResponse.json();
        if (!csrfResponse.ok || !csrfData.csrfToken)
          throw new Error("دریافت اطلاعات امنیتی از سرور ناموفق بود.");
        const response = await fetch(
          `/backend-api/plans/${target.serverId}/delete/`,
          {
            method: "DELETE",
            credentials: "include",
            headers: { "X-CSRFToken": csrfData.csrfToken },
          },
        );
        const result = await response.json();
        if (!response.ok || !result.success)
          throw new Error(result.message || "حذف برنامه از سرور ناموفق بود.");
      }
      update((d) => ({
        ...d,
        custom: d.custom.filter((p) => p.id !== id),
        saved: d.saved.filter((x) => x !== "plan:" + id),
      }));
      setRemove(null);
      notice("پلن حذف شد.");
    } catch (error) {
      notice(error instanceof Error ? error.message : "حذف پلن ناموفق بود.");
    }
  }
  return (
    <main className={`${s.root} wrap page`} dir="rtl">
      <header className={s.hero}>
        <Picture image="hero" alt="چشم‌انداز سفر" />
        <div>
          <small>ره‌نگار / مسیرهای من</small>
          <h1>دفتر مسیرهای من</h1>
          <p>
            برنامه‌های خودت را مرور کن، مسیرهای محبوبت را نگه دار و سفر بعدی را
            آغاز کن.
          </p>
          <Link className={s.light} href="/builder">
            <Plus size={19} /> ساخت پلن جدید
          </Link>
        </div>
        <Compass size={64} strokeWidth={1} />
      </header>
      <section className={s.stats} aria-label="خلاصه برنامه‌ها">
        {[
          { label: "پلن‌های من", n: own.length, icon: CalendarDays },
          { label: "ذخیره‌شده‌ها", n: saved.length, icon: Bookmark },
          { label: "در حال اجرا", n: active ? 1 : 0, icon: Play },
        ].map((x) => (
          <button
            key={x.label}
            onClick={() => setTab(x.label)}
            aria-pressed={tab === x.label}
          >
            <x.icon size={25} />
            <span>
              <small>{x.label}</small>
              <strong>{fa(x.n)}</strong>
            </span>
          </button>
        ))}
      </section>
      <section className={s.toolbar}>
        <div className={s.tabs}>
          {["همه", "پلن‌های من", "ذخیره‌شده‌ها", "در حال اجرا"].map((t) => (
            <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
              {t}
            </button>
          ))}
        </div>
        <label className={s.search}>
          <Search size={18} />
          <input
            aria-label="جستجوی پلن"
            placeholder="جستجوی عنوان یا مقصد"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </section>
      {!ready ? (
        <p>در حال بارگذاری…</p>
      ) : list.length ? (
        <div className={s.grid}>
          {list.map((p) => {
            const mine = own.some((x) => x.id === p.id),
              running = active?.id === p.id,
              bookmarked = data.saved.includes("plan:" + p.id);
            return (
              <article className={s.card} key={p.id}>
                <div className={s.photo}>
                  <Picture image={p.image} alt={p.title} />
                  <span className={s.badge}>
                    {running ? "در حال اجرا" : mine ? "پلن شخصی" : "ذخیره‌شده"}
                  </span>
                  <button
                    className={s.bookmark}
                    aria-label={bookmarked ? "حذف از ذخیره‌ها" : "ذخیره پلن"}
                    aria-pressed={bookmarked}
                    onClick={() =>
                      update((d) => ({
                        ...d,
                        saved: toggle(d.saved, "plan:" + p.id),
                      }))
                    }
                  >
                    <Bookmark
                      size={20}
                      fill={bookmarked ? "currentColor" : "none"}
                    />
                  </button>
                </div>
                <div className={s.body}>
                  <small>
                    <MapPin size={15} /> {p.city} · {fa(p.days)} روز
                  </small>
                  <h2>{p.title}</h2>
                  <p>{p.description}</p>
                  <div className={s.tags}>
                    <span>{p.type}</span>
                    <span>{p.budget}</span>
                    <span>{fa(p.activities.length)} فعالیت</span>
                  </div>
                  {p.start && (
                    <p className={s.date}>
                      <CalendarDays size={15} />{" "}
                      <span>
                        {formatDate(p.start)}
                        {p.end ? " تا " + formatDate(p.end) : ""}
                      </span>
                    </p>
                  )}
                  <div className={s.actions}>
                    {running ? (
                      <Link className={s.primary} href="/active-trip">
                        <CheckCircle2 size={17} /> ادامه سفر
                      </Link>
                    ) : mine ? (
                      <button
                        className={s.primary}
                        onClick={() => start(p)}
                        disabled={!!active}
                      >
                        <Play size={17} /> شروع سفر
                      </button>
                    ) : (
                      <Link
                        className={s.primary}
                        href={"/builder?plan=" + encodeURIComponent(p.id)}
                      >
                        شخصی‌سازی <ArrowLeft size={17} />
                      </Link>
                    )}
                    <Link
                      className={s.icon}
                      aria-label={mine ? "ویرایش پلن" : "مشاهده جزئیات"}
                      href={
                        mine
                          ? "/panel/plancards/" +
                            encodeURIComponent(p.id) +
                            "/edit"
                          : "/plans/" + encodeURIComponent(p.id)
                      }
                    >
                      {mine ? <Pencil size={18} /> : <ArrowLeft size={18} />}
                    </Link>
                    {mine && !running && (
                      <button
                        className={s.icon}
                        aria-label="حذف پلن"
                        onClick={() => setRemove(p)}
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <section className={s.empty}>
          <Compass size={48} strokeWidth={1} />
          <h2>
            {query
              ? "پلنی با این عنوان پیدا نشد"
              : "هنوز برنامه‌ای اینجا نداری"}
          </h2>
          <p>
            یک برنامه اختصاصی بساز یا از گالری ره‌نگار مسیر محبوبت را انتخاب کن.
          </p>
          <div>
            <Link className={s.primary} href="/builder">
              ساخت پلن <Plus size={18} />
            </Link>
            <Link className={s.secondary} href="/plans">
              گالری پلن‌ها
            </Link>
          </div>
        </section>
      )}
      {remove && (
        <div className={s.overlay} onClick={() => setRemove(null)}>
          <section
            role="dialog"
            aria-modal="true"
            aria-label="تأیید حذف پلن"
            className={s.dialog}
            onClick={(e) => e.stopPropagation()}
          >
            <h2>حذف برنامه؟</h2>
            <p>
              «{remove.title}» از پلن‌های شخصی حذف می‌شود. سوابق اجرای قبلی باقی
              می‌مانند.
            </p>
            <div>
              <button className={s.secondary} onClick={() => setRemove(null)}>
                انصراف
              </button>
              <button className={s.primary} onClick={removePlan}>
                حذف برنامه
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
