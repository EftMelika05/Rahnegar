"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { places, type Story } from "@/lib/data";
import { put, useStore } from "@/lib/state";
import { Action, Empty, Heading, Icon, Picture } from "@/components/ui";

export function Editor() {
  const params = useSearchParams(),
    { data, ready } = useStore();
  const id = params.get("id");
  const previous = [...data.drafts, ...data.published].find((s) => s.id === id);
  if (!ready)
    return (
      <div className="wrap page">
        <Empty>در حال بارگذاری…</Empty>
      </div>
    );
  if (!previous)
    return (
      <div className="wrap page">
        <Heading
          title="سفرنامه‌های من"
          description="پیش‌نویس سفرنامه هنگام پایان سفر ساخته می‌شود. برای انتشار یا ویرایش، به سفرنامه‌های خودت برو."
        />
        <Action href="/profile?tab=stories">سفرنامه‌های من</Action>
      </div>
    );
  return <StoryForm key={previous.id} previous={previous} />;
}
function StoryForm({ previous }: { previous: Story }) {
  const router = useRouter(),
    { data, update, notice } = useStore();
  const [title, T] = useState(previous.title || ""),
    [city, C] = useState(previous.city || ""),
    [body, B] = useState(previous?.body || ""),
    [image, P] = useState(previous?.image || "masal"),
    [place, S] = useState(previous?.place || ""),
    [preview, V] = useState(false);
  function uploadCover(file: File | null) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      notice("لطفاً یک فایل تصویری انتخاب کن.");
      return;
    }
    if (file.size > 1200 * 1024) {
      notice("حجم عکس کاور باید کمتر از ۱٫۲ مگابایت باشد.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => P(String(reader.result));
    reader.onerror = () => notice("خواندن تصویر ناموفق بود.");
    reader.readAsDataURL(file);
  }
  function changeStatus(status: "draft" | "published") {
    const story: Story = {
      ...previous,
      title: title.trim(),
      city: city.trim(),
      body: body.trim(),
      image,
      place: place || undefined,
      status,
      publishedAt:
        status === "published"
          ? previous.publishedAt || new Date().toISOString()
          : undefined,
    };
    update((d) => ({
      ...d,
      published:
        status === "published"
          ? put(d.published, story)
          : d.published.filter((x) => x.id !== story.id),
      drafts:
        status === "draft"
          ? put(d.drafts, story)
          : d.drafts.filter((x) => x.id !== story.id),
    }));
    notice(
      status === "draft"
        ? "سفرنامه به پیش‌نویس‌ها برگشت."
        : "سفرنامه منتشر شد.",
    );
    router.push("/profile?tab=stories");
  }
  function deleteStory() {
    update((d) => ({
      ...d,
      published: d.published.filter((x) => x.id !== previous.id),
      drafts: d.drafts.filter((x) => x.id !== previous.id),
    }));
    notice("سفرنامه حذف شد.");
    router.push("/profile?tab=stories");
  }
  function save(publish: boolean) {
    if (publish && (!title.trim() || !city.trim() || !body.trim())) {
      notice("عنوان، شهر و متن را کامل کن.");
      return;
    }
    const story = {
      ...previous,
      id: previous.id,
      title: title.trim(),
      city: city.trim(),
      author: previous?.author || data.user?.name || "مسافر ره‌نگار",
      body: body.trim(),
      image,
      likes: previous?.likes || 0,
      place: place || undefined,
      trip: previous.trip,
      summary: body.trim().slice(0, 200),
      status: publish ? ("published" as const) : ("draft" as const),
      createdAt: previous?.createdAt || new Date().toISOString(),
      publishedAt: publish
        ? previous?.publishedAt || new Date().toISOString()
        : undefined,
      plan: previous.plan,
    };
    update((d) =>
      !d.drafts.some((x) => x.id === previous.id) &&
      !d.published.some((x) => x.id === previous.id)
        ? d
        : publish
          ? {
              ...d,
              published: put(d.published, story),
              drafts: d.drafts.filter((x) => x.id !== story.id),
            }
          : {
              ...d,
              drafts: put(d.drafts, story),
              published: d.published.filter((x) => x.id !== story.id),
            },
    );
    notice(
      publish
        ? previous.status === "published"
          ? "تغییرات سفرنامه ذخیره شد."
          : "سفرنامه منتشر شد."
        : "پیش‌نویس ذخیره شد.",
    );
    if (publish) router.push("/travelogues/" + story.id);
  }
  return (
    <div className="wrap page">
      <Heading
        eyebrow="دفتر سفر"
        title={previous ? "ویرایش سفرنامه" : "نوشتن سفرنامه"}
        description="پیش‌نویس سفر را مرور کن و هر زمان آماده بودی منتشر کن."
      />
      <div className="split builder">
        <form
          className="panel stack"
          onSubmit={(e) => {
            e.preventDefault();
            save(true);
          }}
        >
          <label>
            عنوان سفرنامه
            <input
              value={title}
              onChange={(e) => T(e.target.value)}
              maxLength={100}
              required
            />
          </label>
          <label>
            شهر یا منطقه
            <input
              value={city}
              onChange={(e) => C(e.target.value)}
              maxLength={50}
              required
            />
          </label>
          <label>
            تصویر کاور سفرنامه
            <input
              type="file"
              accept="image/*"
              onChange={(e) => uploadCover(e.currentTarget.files?.[0] || null)}
            />
            <small>یک تصویر برای کاور انتخاب کن (حداکثر ۱٫۲ مگابایت).</small>
          </label>
          {image.startsWith("data:") && (
            <button
              type="button"
              className="button secondary"
              onClick={() => P("masal")}
            >
              حذف کاور انتخاب‌شده
            </button>
          )}
          <label>
            متن سفرنامه
            <textarea
              rows={9}
              value={body}
              onChange={(e) => B(e.target.value)}
              required
              maxLength={10000}
            />
          </label>
          <div className="row">
            <button className="button">
              {previous.status === "published"
                ? "ذخیره تغییرات"
                : "انتشار سفرنامه"}{" "}
              <Icon name="arrow" />
            </button>
            {previous.status !== "published" && (
              <button
                type="button"
                className="button secondary"
                onClick={() => save(false)}
              >
                ذخیره پیش‌نویس
              </button>
            )}
            {previous.status === "published" && (
              <>
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => changeStatus("draft")}
                >
                  لغو انتشار
                </button>
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => {
                    if (window.confirm("این سفرنامه برای همیشه حذف شود؟"))
                      deleteStory();
                  }}
                >
                  حذف سفرنامه
                </button>
              </>
            )}
            <button
              type="button"
              className="button secondary"
              onClick={() => V(!preview)}
            >
              {preview ? "بستن پیش‌نمایش" : "پیش‌نمایش"}
            </button>
          </div>
        </form>
        <aside className="panel">
          {image.startsWith("data:") ? (
            <img className="mini-cover" src={image} alt="کاور سفرنامه" />
          ) : (
            <Picture className="mini-cover" image={image} />
          )}
          <h2>{title || "تصویر جلد سفرنامه"}</h2>
          {preview && (
            <>
              <p className="muted">
                {city} · {data.user?.name || previous.author}
              </p>
              <p className="preserve">
                {body || "متن سفرنامه هنوز وارد نشده است."}
              </p>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
