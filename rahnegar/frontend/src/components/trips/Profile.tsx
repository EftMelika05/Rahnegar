"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Bookmark,
  MapPin,
  NotebookPen,
  UserRound,
  CheckCircle2,
  PlayCircle,
  Pencil,
  CalendarDays,
  Camera,
  Mail,
  Phone,
  LockKeyhole,
  AtSign,
  Save,
  X,
  LogOut,
  Ban,
} from "lucide-react";

import { deleteStory } from "@/lib/travelogues-api";
import { fa, places, plans, stories, type Plan, type Story } from "@/lib/data";

import { useStore, type Trip } from "@/lib/state";
import {
  Action,
  Empty,
  PlaceCard,
  PlanCard,
  StoryCard,
  Picture,
} from "@/components/ui";

import { formatDate } from "@/lib/jalali";
import { publicPlans } from "@/lib/planner";
import s from "./Profile.module.css";
import { getMyExecutions, getExecution } from "@/lib/executions-api";

import { getPlanFromServer } from "@/lib/plans-api";

const mainTabs = [
  { id: "account", label: "اطلاعات حساب", icon: UserRound },
  { id: "saved", label: "ذخیره‌ها", icon: Bookmark },
  { id: "plans", label: "پلن‌کارت‌ها", icon: CalendarDays },
  { id: "stories", label: "سفرنامه‌ها", icon: NotebookPen },
] as const;

async function readApiResponse<T>(
  response: Response,
  endpoint: string,
  allowNotFound = false,
): Promise<T> {
  const responseText = await response.text();
  let result: any;

  try {
    result = responseText ? JSON.parse(responseText) : {};
  } catch {
    const isHtml = /<!doctype html|<html[\s>]/i.test(responseText);

    if (isHtml) {
      throw new Error(
        `به‌جای پاسخ JSON از مسیر ${endpoint} صفحه HTML دریافت شد (HTTP ${response.status}). مسیر API را بررسی کن.`,
      );
    }

    throw new Error(`پاسخ سرور معتبر نیست (HTTP ${response.status}).`);
  }

  if (!response.ok && !(allowNotFound && response.status === 404)) {
    throw new Error(
      result?.message ||
        `درخواست به ${endpoint} ناموفق بود (HTTP ${response.status}).`,
    );
  }

  return result as T;
}
// دریافت CSRF Token
async function getCsrfToken(): Promise<string> {
  const endpoint = "/backend-api/accounts/csrf/";
  const response = await fetch(endpoint, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });

  const result = await readApiResponse<{ csrfToken?: string }>(
    response,
    endpoint,
  );

  if (!result.csrfToken) {
    throw new Error("دریافت اطلاعات امنیتی از سرور ناموفق بود.");
  }

  return result.csrfToken;
}

export function Profile() {
  const { data, ready, update, acceptServerData, notice, logout } = useStore();

  const router = useRouter();
  const params = useSearchParams();

  const tab = mainTabs.find((t) => t.id === params.get("tab"))?.id || "account";

  const [planTab, setPlanTab] = useState<"active" | "finished">("active");
  const [accountEditing, setAccountEditing] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [activeExecution, setActiveExecution] = useState<{
    id: string;
    title: string;
    currentDay: number;
    totalDays: number;
    startDate: string | null;
    planCardId: string;
  } | null>(null);
  const [loadingExecution, setLoadingExecution] = useState(true);
  const [cancellingExecution, setCancellingExecution] = useState(false);

  // وضعیت اجرای سفر از بک‌اند خوانده می‌شود؛ منبع اصلی تشخیص سفر فعال دیتابیس است.
  useEffect(() => {
    if (!ready || !data.user) {
      setLoadingExecution(false);
      setActiveExecution(null);
      return;
    }

    setLoadingExecution(true);
    let mounted = true;

    const loadActiveExecution = async () => {
      try {
        const endpoint = "/backend-api/executions/active/";
        const response = await fetch(endpoint, {
          method: "GET",
          credentials: "include",
          headers: { Accept: "application/json" },
          cache: "no-store",
        });
        // پاسخ 404 یعنی در حال حاضر اجرای فعالی وجود ندارد.
        const result = await readApiResponse<any>(response, endpoint, true);

        if (!mounted) return;

        if (response.ok && result.success && result.execution) {
          setActiveExecution({
            id: String(result.execution.id),
            title: result.execution.title,
            currentDay: Number(result.execution.currentDay || 1),
            totalDays: Number(result.execution.totalDays || 1),
            startDate: result.execution.startDate || null,
            planCardId: String(result.execution.planCardId),
          });
        } else {
          // پاسخ 404 یعنی کاربر در حال حاضر اجرای فعالی ندارد.
          setActiveExecution(null);
          if (response.status !== 404) {
            console.error("Load active execution failed:", result);
          }
        }
      } catch (error) {
        if (mounted) {
          setActiveExecution(null);
          console.error("Load active execution error:", error);
        }
      } finally {
        if (mounted) setLoadingExecution(false);
      }
    };

    loadActiveExecution();
    return () => {
      mounted = false;
    };
  }, [ready, data.user?.id]);
  // دریافت سفرهای پایان‌یافته از بک‌اند
  useEffect(() => {
    if (!ready || !data.user) return;

    let cancelled = false;

    async function loadHistory() {
      try {
        const summaries = await getMyExecutions("completed");

        const trips: Trip[] = await Promise.all(
          summaries.map(async (summary): Promise<Trip> => {
            const [execution, plan] = await Promise.all([
              getExecution(summary.id),
              getPlanFromServer(summary.planCardId),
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
              finished: execution.updatedAt?.slice(0, 10) || execution.endDate,
              memories,
              expenses: [],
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
          console.error("Load profile history failed:", error);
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
  }, [ready, data.user?.id, acceptServerData, notice]);

  const handleCancelExecution = async () => {
    if (!activeExecution || cancellingExecution) return;

    const confirmed = window.confirm(
      `آیا از لغو سفر «${activeExecution.title}» مطمئنی؟\n\nاطلاعات و سوابق این سفر در دیتابیس باقی می‌ماند و فقط وضعیت آن به لغوشده تغییر می‌کند.`,
    );
    if (!confirmed) return;

    try {
      setCancellingExecution(true);
      const csrfToken = await getCsrfToken();
      const endpoint = `/backend-api/executions/${encodeURIComponent(activeExecution.id)}/cancel/`;
      const response = await fetch(endpoint, {
        method: "POST",
        credentials: "include",
        headers: {
          Accept: "application/json",
          "X-CSRFToken": csrfToken,
        },
      });
      const result = await readApiResponse<any>(response, endpoint);

      if (!response.ok || !result.success) {
        throw new Error(result.message || "لغو اجرای سفر ناموفق بود.");
      }

      setActiveExecution(null);
      // نسخه محلی قدیمی نیز از حالت جاری خارج می‌شود؛ رکورد دیتابیس حذف نمی‌شود.
      acceptServerData((d) => ({ ...d, active: null }));
      notice(result.message || "اجرای سفر با موفقیت لغو شد.");
    } catch (error) {
      console.error("Cancel execution error:", error);
      notice(error instanceof Error ? error.message : "خطا در ارتباط با سرور.");
    } finally {
      setCancellingExecution(false);
    }
  };

  const setTab = (id: (typeof mainTabs)[number]["id"]) => {
    setAccountEditing(false);
    router.replace("/profile?tab=" + id, { scroll: false });
  };

  // ذخیره‌ها
  const savedPlaces = places.filter((p) =>
    data.saved.includes(`place:${p.id}`),
  );

  const savedPlans = [
    ...plans,
    ...publicPlans(data.published),
    ...data.custom,
  ].filter(
    (p, i, list) =>
      data.saved.includes(`plan:${p.id}`) &&
      list.findIndex((x) => x.id === p.id) === i,
  );

  const savedStories = [...data.published, ...stories].filter(
    (story, i, list) =>
      data.saved.includes(`story:${story.id}`) &&
      list.findIndex((x) => x.id === story.id) === i,
  );

  const activePlan = data.active?.plan ? [data.active.plan] : [];
  const matchingActivePlan = activeExecution
    ? activePlan.filter(
        (plan) =>
          String(plan.serverId ?? plan.id) === activeExecution.planCardId,
      )
    : [];

  const finishedTrips = data.history
    .filter((t) => !!t.finished)
    .sort((a, b) => (b.finished || "").localeCompare(a.finished || ""));

  const authoredStories = data.published;
  const drafts = data.drafts;

  const scrollRow = <T,>(
    items: T[],
    render: (item: T) => ReactNode,
    empty: string,
  ) =>
    items.length ? (
      <div className={s.horizontalRow}>
        {items.map((item, index) => (
          <div className={s.horizontalCard} key={(item as any).id || index}>
            {render(item)}
          </div>
        ))}
      </div>
    ) : (
      <div className={s.rowEmpty}>{empty}</div>
    );

  // آپلود عکس پروفایل
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const file = input.files?.[0];

    if (!file) return;

    // بررسی فرمت فایل
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      notice("فقط تصاویر JPG، PNG و WEBP مجاز هستند.");
      input.value = "";
      return;
    }

    // بررسی حجم فایل (حداکثر 5 مگابایت)
    if (file.size > 5 * 1024 * 1024) {
      notice("حجم عکس نباید بیشتر از ۵ مگابایت باشد.");
      input.value = "";
      return;
    }

    try {
      setUploadingImage(true);

      // دریافت CSRF Token
      const csrfToken = await getCsrfToken();

      // آماده‌سازی فایل برای ارسال
      const formData = new FormData();
      formData.append("profile_image", file);

      // ارسال تصویر به بک‌اند
      const endpoint = "/backend-api/accounts/profile/upload-image/";
      const response = await fetch(endpoint, {
        method: "POST",
        credentials: "include",
        headers: {
          Accept: "application/json",
          "X-CSRFToken": csrfToken,
        },
        body: formData,
      });

      const result = await readApiResponse<any>(response, endpoint);

      // به‌روزرسانی عکس در اطلاعات محلی
      const user = {
        ...data.user!,
        avatar: result.profile_image_url,
      };

      if (result.success !== true)
        throw new Error(result.message || "ثبت اطلاعات در سرور تأیید نشد.");
      acceptServerData((d) => ({
        ...d,
        user,
      }));

      notice(result.message || "تصویر پروفایل با موفقیت تغییر کرد.");
    } catch (error) {
      console.error("Profile image upload error:", error);

      notice(error instanceof Error ? error.message : "خطا در ارتباط با سرور.");
    } finally {
      setUploadingImage(false);
      input.value = "";
    }
  };

  // ذخیره اطلاعات حساب
  // ذخیره اطلاعات حساب در بک‌اند
  const handleProfileSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (savingProfile || !data.user) return;

    const f = new FormData(e.currentTarget);

    // دریافت نام کامل از همان فیلد فعلی فرانت‌اند
    const fullName = String(f.get("name") || "").trim();
    const nameParts = fullName.split(/\s+/);
    const firstName = nameParts.shift() || "";
    const lastName = nameParts.join(" ");

    const username = String(f.get("username") || "").trim();
    const email = String(f.get("email") || "").trim();
    const mobile = String(f.get("mobile") || "").trim();
    const bio = String(f.get("bio") || "").trim();

    if (!firstName || !lastName || !username) {
      notice("نام، نام خانوادگی و نام کاربری الزامی هستند.");
      return;
    }

    try {
      setSavingProfile(true);

      const csrfToken = await getCsrfToken();

      const endpoint = "/backend-api/accounts/profile/update/";

      const response = await fetch(endpoint, {
        method: "POST",
        credentials: "include",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "X-CSRFToken": csrfToken,
        },
        body: JSON.stringify({
          username,
          first_name: firstName,
          last_name: lastName,
          email: email || null,
          mobile: mobile || null,
          biography: bio,
        }),
      });

      const result = await readApiResponse<any>(response, endpoint);

      if (result.success !== true) {
        throw new Error(result.message || "ثبت اطلاعات در سرور تأیید نشد.");
      }

      // فقط پس از موفقیت بک‌اند، اطلاعات محلی به‌روزرسانی می‌شوند.
      const user = {
        ...data.user,
        name: `${firstName} ${lastName}`,
        username,
        email,
        mobile,
        bio,
        contact: email || mobile || "",
      };

      acceptServerData((d) => ({
        ...d,
        user,
      }));

      setAccountEditing(false);

      notice(result.message || "اطلاعات حساب با موفقیت ذخیره شد.");
    } catch (error) {
      console.error("Profile update error:", error);

      notice(error instanceof Error ? error.message : "خطا در ارتباط با سرور.");
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className={`wrap page ${s.profile}`} dir="rtl">
      <section className={s.hero}>
        <div className={s.heroContent}>
          <span className={s.heroEyebrow}>دفتر شخصی مسافر · ره‌نگار</span>

          <h1>{data.user?.name || "پروفایل مسافر"}</h1>

          <p>{data.user?.bio || "مسیرهای من، خاطرات من و مقصدهای آینده."}</p>

          {data.user ? (
            <div className={s.heroActions}>
              <Link href="/panel/plancards">
                مدیریت پلن‌ها <ArrowLeft size={16} />
              </Link>

              <Link href="/history">سوابق سفر</Link>
            </div>
          ) : (
            <Action href="/auth">ورود / ثبت‌نام</Action>
          )}
        </div>

        {data.user?.avatar ? (
          <img
            className={s.heroAvatar}
            src={data.user.avatar}
            alt="تصویر حساب"
          />
        ) : (
          <span className={s.heroAvatar}>
            <UserRound size={42} />
          </span>
        )}
      </section>

      {data.user && (
        <div className={s.stats}>
          {[
            [data.custom.length, "پلن شخصی"],
            [data.history.filter((t) => t.finished).length, "سفر پایان‌یافته"],
            [authoredStories.length, "سفرنامه منتشرشده"],
            [data.saved.length, "ذخیره‌ها"],
          ].map(([value, label]) => (
            <div key={label}>
              <strong>{fa(Number(value))}</strong>
              <span>{label}</span>
            </div>
          ))}
        </div>
      )}

      {data.user && (
        <nav className={s.mainTabs} aria-label="بخش‌های پروفایل">
          {mainTabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={tab === id ? s.selectedTab : ""}
              aria-pressed={tab === id}
              onClick={() => setTab(id)}
            >
              <Icon size={18} strokeWidth={1.8} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      )}

      {!ready ? (
        <Empty>در حال بارگذاری اطلاعات پروفایل…</Empty>
      ) : !data.user ? (
        <Empty>برای مشاهده دفتر شخصی، وارد حساب کاربری شو.</Empty>
      ) : (
        <>
          {tab === "account" && (
            <section className={s.accountSection}>
              {data.user ? (
                <>
                  <div className={s.accountTop}>
                    <div className={s.accountIntro}>
                      <div className={s.avatarWrap}>
                        {data.user.avatar ? (
                          <img
                            className={s.profileAvatar}
                            src={data.user.avatar}
                            alt="عکس پروفایل"
                          />
                        ) : (
                          <span className={s.accountAvatar}>
                            <UserRound size={28} />
                          </span>
                        )}
                        {accountEditing && (
                          <label
                            className={s.avatarChange}
                            title="تغییر عکس پروفایل"
                          >
                            <Camera size={16} />
                            <input
                              type="file"
                              accept="image/*"
                              aria-label="انتخاب عکس پروفایل"
                              onChange={handleImageUpload}
                            />
                          </label>
                        )}
                      </div>
                      <div>
                        <h2>اطلاعات حساب</h2>
                        <p>
                          اطلاعات شخصی و راه‌های ارتباطی حسابت را مدیریت کن.
                        </p>
                      </div>
                    </div>
                    {!accountEditing && (
                      <button
                        type="button"
                        className={s.saveAccountButton}
                        onClick={() => setAccountEditing(true)}
                      >
                        <Pencil size={16} />
                        ویرایش اطلاعات
                      </button>
                    )}
                  </div>

                  <form
                    key={accountEditing ? "account-edit" : "account-view"}
                    className={s.accountDetails}
                    onSubmit={handleProfileSubmit}
                  >
                    <div className={s.accountFields}>
                      <label className={s.accountField}>
                        <span>
                          <AtSign size={16} /> نام کاربری
                        </span>
                        <input
                          name="username"
                          defaultValue={data.user.username || ""}
                          dir="ltr"
                          readOnly={!accountEditing}
                          placeholder="نام کاربری خودت را وارد کن"
                        />
                      </label>
                      <label className={`${s.accountField} ${s.bioField}`}>
                        <span>درباره من</span>
                        <textarea
                          name="bio"
                          defaultValue={data.user.bio || ""}
                          readOnly={!accountEditing}
                          rows={3}
                          placeholder="چند کلمه درباره خودت…"
                        />
                      </label>
                      <label className={s.accountField}>
                        <span>
                          <UserRound size={16} /> نام و نام خانوادگی
                        </span>
                        <input
                          required
                          name="name"
                          defaultValue={data.user.name}
                          readOnly={!accountEditing}
                        />
                      </label>
                      <label className={s.accountField}>
                        <span>
                          <Mail size={16} /> ایمیل
                        </span>
                        <input
                          name="email"
                          type="email"
                          defaultValue={
                            data.user.email ||
                            (data.user.contact.includes("@")
                              ? data.user.contact
                              : "")
                          }
                          readOnly={!accountEditing}
                          dir="ltr"
                          placeholder="name@example.com"
                        />
                      </label>
                      <label className={s.accountField}>
                        <span>
                          <Phone size={16} /> شماره موبایل
                        </span>
                        <input
                          name="mobile"
                          defaultValue={
                            data.user.mobile ||
                            (/^(?:\+98|0)9\d{9}$/.test(data.user.contact)
                              ? data.user.contact
                              : "")
                          }
                          readOnly={!accountEditing}
                          dir="ltr"
                          placeholder="09xxxxxxxxx"
                        />
                      </label>
                      <div className={s.accountField}>
                        <span>
                          <LockKeyhole size={16} /> رمز عبور
                        </span>
                        <div className={s.passwordRow}>
                          <input
                            aria-label="رمز عبور"
                            value="••••••••••••"
                            readOnly
                            dir="ltr"
                          />
                          <Link
                            href="/auth?mode=forgot"
                            className={s.recoveryLink}
                          >
                            بازیابی رمز عبور
                          </Link>
                        </div>
                        <small>رمز عبور برای حفظ امنیت قابل مشاهده نیست.</small>
                      </div>
                      <div className={s.accountField}>
                        <span>
                          <CalendarDays size={16} /> تاریخ عضویت
                        </span>
                        <input
                          value={formatJoinDate(data.user.joinedAt)}
                          readOnly
                        />
                      </div>

                      <small>رمز عبور برای حفظ امنیت قابل مشاهده نیست.</small>
                    </div>
                    {accountEditing && (
                      <div className={s.accountFormActions}>
                        <button
                          type="submit"
                          className={s.saveAccountButton}
                          disabled={savingProfile}
                        >
                          <Save size={16} />
                          {savingProfile ? "در حال ذخیره..." : "ذخیره تغییرات"}
                        </button>
                        <button
                          type="button"
                          className={s.cancelAccountButton}
                          onClick={() => setAccountEditing(false)}
                        >
                          <X size={16} /> انصراف
                        </button>
                      </div>
                    )}
                  </form>
                  <div className={s.logoutPanel}>
                    <div>
                      <h3>خروج از حساب کاربری</h3>
                      <p>
                        با خروج، اطلاعات سفرهای ذخیره‌شده در این مرورگر حذف
                        نمی‌شوند.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const success = await logout();

                        if (success) {
                          router.replace("/auth?mode=login");
                        }
                      }}
                    >
                      <LogOut size={18} /> خروج از حساب
                    </button>
                  </div>
                </>
              ) : (
                <Empty>برای مشاهده و ویرایش اطلاعات حساب ابتدا وارد شو.</Empty>
              )}
            </section>
          )}

          {tab === "saved" && (
            <div className={s.contentSections}>
              <ProfileRow
                title="سفرنامه‌های ذخیره‌شده"
                icon={<NotebookPen size={19} />}
                count={savedStories.length}
              >
                {scrollRow(
                  savedStories,
                  (story) => (
                    <StoryCard story={story as Story} />
                  ),
                  "هنوز سفرنامه‌ای ذخیره نکرده‌ای.",
                )}
              </ProfileRow>

              <ProfileRow
                title="پلن‌کارت‌های ذخیره‌شده"
                icon={<CalendarDays size={19} />}
                count={savedPlans.length}
              >
                {scrollRow(
                  savedPlans,
                  (plan) => (
                    <PlanCard plan={plan as Plan} />
                  ),
                  "هنوز پلن‌کارتی ذخیره نکرده‌ای.",
                )}
              </ProfileRow>

              <ProfileRow
                title="مکان‌های ذخیره‌شده"
                icon={<MapPin size={19} />}
                count={savedPlaces.length}
              >
                {scrollRow(
                  savedPlaces,
                  (place) => (
                    <PlaceCard place={place as (typeof places)[number]} />
                  ),
                  "هنوز مکانی ذخیره نکرده‌ای.",
                )}
              </ProfileRow>
            </div>
          )}

          {tab === "plans" && (
            <section className={s.contentSection}>
              <div className={s.sectionHeader}>
                <div>
                  <h2>پلن‌کارت‌های من</h2>
                  <p>سفرهای در حال اجرا و برنامه‌هایی که به پایان رسانده‌ای.</p>
                </div>

                <Link className={s.writeButton} href="/panel/plancards">
                  مدیریت همه پلن‌ها <ArrowLeft size={18} />
                </Link>
              </div>

              <div
                className={s.innerTabs}
                role="tablist"
                aria-label="وضعیت پلن‌کارت‌ها"
              >
                <button
                  role="tab"
                  aria-selected={planTab === "active"}
                  className={planTab === "active" ? s.innerSelected : ""}
                  onClick={() => setPlanTab("active")}
                >
                  <PlayCircle size={17} /> در حال اجرا
                </button>

                <button
                  role="tab"
                  aria-selected={planTab === "finished"}
                  className={planTab === "finished" ? s.innerSelected : ""}
                  onClick={() => setPlanTab("finished")}
                >
                  <CheckCircle2 size={17} /> پایان‌یافته
                </button>
              </div>

              {planTab === "active" ? (
                loadingExecution ? (
                  <Empty>در حال بررسی سفر جاری…</Empty>
                ) : activeExecution ? (
                  <div className={s.activeExecutionWrap}>
                    <div className={s.planGrid}>
                      {matchingActivePlan.map((plan) => (
                        <PlanCard key={plan.id} plan={plan} />
                      ))}
                      {!matchingActivePlan.length && (
                        <article className={s.activeExecutionCard}>
                          <span className={s.activeExecutionStatus}>
                            <PlayCircle size={16} /> در حال اجرا
                          </span>
                          <h3>{activeExecution.title}</h3>
                          <p>
                            روز {fa(activeExecution.currentDay)} از{" "}
                            {fa(activeExecution.totalDays)}
                            {activeExecution.startDate
                              ? ` · شروع ${formatDate(activeExecution.startDate)}`
                              : ""}
                          </p>
                        </article>
                      )}
                    </div>
                    <div className={s.activeExecutionActions}>
                      {data.active && (
                        <Action href="/active-trip">ادامه سفر جاری</Action>
                      )}
                      <button
                        type="button"
                        className={s.cancelExecutionButton}
                        onClick={handleCancelExecution}
                        disabled={cancellingExecution}
                      >
                        <Ban size={17} />
                        {cancellingExecution
                          ? "در حال لغو…"
                          : "لغو پلن‌کارت جاری"}
                      </button>
                    </div>
                    <p className={s.cancelExecutionHint}>
                      با لغو سفر، اطلاعات و سوابق آن حذف نمی‌شود و فقط وضعیت
                      اجرا به «لغوشده» تغییر می‌کند.
                    </p>
                  </div>
                ) : (
                  <Empty>
                    در حال حاضر سفری در حال اجرا نداری.{" "}
                    <Action href="/plans">دیدن پلن‌کارت‌ها</Action>
                  </Empty>
                )
              ) : finishedTrips.length ? (
                <div className={s.finishedGrid}>
                  {finishedTrips.map((trip) => (
                    <Link
                      key={trip.id}
                      className={s.finishedCard}
                      href={"/panel/runs/" + encodeURIComponent(trip.id)}
                    >
                      <div className={s.finishedPhoto}>
                        <Picture image={trip.plan.image} />

                        <span>
                          <CheckCircle2 size={14} /> پایان‌یافته
                        </span>
                      </div>

                      <div className={s.finishedBody}>
                        <small>
                          <MapPin size={14} /> {trip.plan.city} ·{" "}
                          {formatDate(trip.finished)}
                        </small>

                        <h3>{trip.plan.title}</h3>

                        <div className={s.tripMetrics}>
                          <span>
                            <CalendarDays size={16} /> {fa(trip.plan.days)} روز
                          </span>

                          <span>
                            <CheckCircle2 size={16} /> {fa(trip.done.length)}{" "}
                            فعالیت انجام‌شده
                          </span>
                        </div>

                        <span className={s.cardLink}>
                          مشاهده خلاصه سفر <ArrowLeft size={16} />
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <Empty>
                  هنوز پلن‌کارتی را به پایان نرسانده‌ای.{" "}
                  <Action href="/panel/plancards">دفتر مسیرهای من</Action>
                </Empty>
              )}
            </section>
          )}

          {tab === "stories" && (
            <div className={s.contentSections}>
              <Link className="button" href="/travelogues/new">ساخت سفرنامه جدید</Link>
              <ProfileRow
                title="سفرنامه‌های منتشرشده"
                icon={<CheckCircle2 size={19} />}
                count={authoredStories.length}
              >
                {authoredStories.length ? (
                  <div className={s.journalGrid}>
                    {authoredStories.map((story) => (
                      <JournalCard key={story.id} story={story} />
                    ))}
                  </div>
                ) : (
                  <div className={s.journalEmpty}>
                    <NotebookPen size={32} />
                    <h3>هنوز روایتی منتشر نکرده‌ای</h3>
                    <Link href="/travelogues/new">نوشتن سفرنامه تازه</Link>
                    <p>پیش‌نویس‌های ذخیره‌شده‌ات را از بخش پایین منتشر کن.</p>

                    <Link href="/explore">
                      کشف روایت‌های مسافران <ArrowLeft size={16} />
                    </Link>
                  </div>
                )}
              </ProfileRow>

              <ProfileRow
                title="پیش‌نویس‌ها"
                icon={<Pencil size={19} />}
                count={drafts.length}
              >
                {drafts.length ? (
                  <div className={s.journalGrid}>
                    {drafts.map((story) => (
                      <JournalCard
                        key={story.id}
                        story={story}
                        draft
                        onDelete={() => {
                          if (window.confirm("این پیش‌نویس حذف شود؟")) {
                            deleteStory(story.id)
                              .then(() =>
                                acceptServerData((d) => ({
                                  ...d,
                                  drafts: d.drafts.filter((x) => x.id !== story.id),
                                })),
                              )
                              .catch(() => notice("حذف پیش‌نویس ناموفق بود."));
                          }
                        }}
                      />
                    ))}
                  </div>
                ) : (
                  <div className={s.journalEmpty}>
                    <Pencil size={30} />
                    <h3>دفتر خاطرات منتظر سفر بعدی است</h3>
                    <p>پس از پایان سفر، پیش‌نویس خصوصی اینجا قرار می‌گیرد.</p>

                    <Link href="/history">
                      سوابق سفر <ArrowLeft size={16} />
                    </Link>
                  </div>
                )}
              </ProfileRow>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function formatJoinDate(value?: string) {
  if (!value) return "ثبت نشده";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "ثبت نشده";

  return formatDate(value);
}

function ProfileRow({
  title,
  icon,
  count,
  action,
  children,
}: {
  title: string;
  icon: ReactNode;
  count: number;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={s.contentSection}>
      <div className={s.sectionHeader}>
        <div className={s.rowTitle}>
          {icon}

          <div>
            <h2>{title}</h2>
            <span>{fa(count)} مورد</span>
          </div>
        </div>

        {action}
      </div>

      {children}
    </section>
  );
}

function JournalCard({
  story,
  draft = false,
  onDelete,
}: {
  story: Story;
  draft?: boolean;
  onDelete?: () => void;
}) {
  const photo = /^(data:|https?:)/.test(story.image || "")
    ? story.image
    : story.photos?.[0] || story.journal?.find((j) => j.photo)?.photo;

  const href = draft
    ? "/travelogues/edit?id=" + encodeURIComponent(story.id)
    : "/travelogues/" + encodeURIComponent(story.id);

  const excerpt = (
    story.summary ||
    story.body ||
    story.journal?.find((j) => j.text)?.text ||
    "خاطرات این مسیر را در دفتر سفر دنبال کن."
  ).trim();

  return (
    <article className={s.journalCard}>
      <Link className={s.journalPhoto} href={href}>
        {photo ? (
          <img src={photo} alt="تصویر ثبت‌شده سفر" />
        ) : (
          <Picture image={story.image || "hero"} />
        )}

        <span>{draft ? "خصوصی · پیش‌نویس" : "منتشرشده"}</span>
      </Link>

      <div className={s.journalBody}>
        <small>
          <MapPin size={14} />
          {story.city || "مقصد ثبت نشده"} ·{" "}
          {formatDate(story.publishedAt || story.createdAt)}
        </small>

        <Link href={href}>
          <h3>{story.title || "سفرنامه بدون عنوان"}</h3>
        </Link>

        <p>{excerpt}</p>

        <div className={s.journalActions}>
          <Link href={href}>
            {draft ? "ویرایش و انتشار" : "خواندن سفرنامه"}{" "}
            <ArrowLeft size={16} />
          </Link>

          {!draft && (
            <Link href={"/travelogues/edit?id=" + encodeURIComponent(story.id)}>
              مدیریت / ویرایش
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
