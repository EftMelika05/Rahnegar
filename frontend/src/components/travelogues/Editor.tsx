"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { fa, type Story } from "@/lib/data";
import { put, useStore } from "@/lib/state";
import { Action, Empty, Heading } from "@/components/ui";
import { Ico } from "./icons";
import { Photo, StoryView } from "./StoryView";
import st from "./Editor.module.css";

type Journal = NonNullable<Story["journal"]>;
type Errors = { title?: boolean; city?: boolean };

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

/* ───────────── پیش‌نمایش تمام‌صفحه ───────────── */
function PreviewModal({ story, avatar, onClose }: { story: Story; avatar?: string; onClose: () => void }) {
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
  return (
    <div className={st.modal} role="dialog" aria-modal="true" aria-label="پیش‌نمایش سفرنامه">
      <div className={st.modalBar}>
        <div className={st.modalTitle}>
          <strong>پیش‌نمایش سفرنامه</strong>
          <small>همان چیزی که بعد از انتشار دیگران می‌بینند</small>
        </div>
        <div className={st.seg} role="group" aria-label="اندازهٔ نمایش">
          <button type="button" aria-pressed={device === "desktop"} className={device === "desktop" ? st.segOn : ""} onClick={() => setDevice("desktop")}>
            <Ico name="monitor" size={16} />
            دسکتاپ
          </button>
          <button type="button" aria-pressed={device === "mobile"} className={device === "mobile" ? st.segOn : ""} onClick={() => setDevice("mobile")}>
            <Ico name="phone" size={16} />
            موبایل
          </button>
        </div>
        <button ref={closeRef} type="button" className={st.modalClose} onClick={onClose}>
          <Ico name="close" size={18} />
          بستن
        </button>
      </div>
      <div className={st.modalScroll}>
        <div className={`${st.frame} ${device === "mobile" ? st.frameMobile : ""}`}>
          <StoryView story={story} avatar={avatar} preview />
        </div>
      </div>
    </div>
  );
}

/* ───────────── فرم ویرایش ───────────── */
function StoryForm({ previous }: { previous: Story }) {
  const router = useRouter(),
    { data, update, notice } = useStore();
  const [title, T] = useState(previous.title || ""),
    [city, C] = useState(previous.city || ""),
    [image, P] = useState(previous?.image || "masal"),
    [photos, setPhotos] = useState<string[]>(previous.photos || []),
    [journal, setJournal] = useState<Journal>(previous.journal || []);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [dragging, setDragging] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const snapshot = JSON.stringify({ title, city, image, photos, journal });
  const [saved, setSaved] = useState(snapshot);
  const dirty = snapshot !== saved;
  const isPublished = previous.status === "published";
  const customCover = image.startsWith("data:");
  const author = previous.author || data.user?.name || "مسافر ره‌نگار";
  const avatar = data.user?.avatar && data.user.name === author ? data.user.avatar : undefined;

  // هشدار خروج از صفحه با تغییرات ذخیره‌نشده
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // سفرنامه‌ای که همین حالا در فرم است؛ ورودی پیش‌نمایش و کارت کنار صفحه
  const draftStory: Story = useMemo(
    () => ({ ...previous, title: title.trim(), city: city.trim(), image, photos, journal, place: previous.place, author }),
    [previous, title, city, image, photos, journal, author],
  );
  const closePreview = useCallback(() => setPreviewOpen(false), []);

  function readPhoto(file: File | undefined, apply: (url: string) => void, maxKb = 300) {
    if (!file) return;
    if (!file.type.startsWith("image/")) return notice("لطفاً یک فایل تصویری انتخاب کن.");
    if (file.size > maxKb * 1024) return notice(maxKb >= 1000 ? "حجم عکس کاور باید کمتر از ۱٫۲ مگابایت باشد." : `حجم هر عکس باید کمتر از ${fa(maxKb)} کیلوبایت باشد.`);
    const reader = new FileReader();
    reader.onload = () => apply(String(reader.result));
    reader.onerror = () => notice("خواندن تصویر ناموفق بود.");
    reader.readAsDataURL(file);
  }
  const uploadCover = (file: File | undefined) => readPhoto(file, P, 1200);
  function patchJournal(index: number, photo?: string) {
    setJournal((old) => old.map((j, i) => (i === index ? { ...j, photo } : j)));
  }
  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    uploadCover(e.dataTransfer.files?.[0]);
  }

  function changeStatus(status: "draft" | "published") {
    const story: Story = {
      ...previous,
      title: title.trim(),
      city: city.trim(),
      image,
      photos,
      journal,
      place: previous.place,
      status,
      publishedAt: status === "published" ? previous.publishedAt || new Date().toISOString() : undefined,
    };
    update((d) => ({
      ...d,
      published: status === "published" ? put(d.published, story) : d.published.filter((x) => x.id !== story.id),
      drafts: status === "draft" ? put(d.drafts, story) : d.drafts.filter((x) => x.id !== story.id),
    }));
    notice(status === "draft" ? "سفرنامه به پیش‌نویس‌ها برگشت." : "سفرنامه منتشر شد.");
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
    if (publish) {
      const next: Errors = { title: !title.trim(), city: !city.trim() };
      if (next.title || next.city) {
        setErrors(next);
        notice("عنوان و شهر یا منطقه را کامل کن.");
        const first = next.title ? "f-title" : "f-city";
        document.getElementById(first)?.focus();
        return;
      }
    }
    setErrors({});
    const story = {
      ...previous,
      id: previous.id,
      title: title.trim(),
      city: city.trim(),
      author,
      image,
      photos,
      journal,
      likes: previous?.likes || 0,
      place: previous.place,
      trip: previous.trip,
      summary: journal.map((entry) => entry.text.trim()).filter(Boolean).join(" ").slice(0, 200),
      status: publish ? ("published" as const) : ("draft" as const),
      createdAt: previous?.createdAt || new Date().toISOString(),
      publishedAt: publish ? previous?.publishedAt || new Date().toISOString() : undefined,
      plan: previous.plan,
    };
    update((d) =>
      !d.drafts.some((x) => x.id === previous.id) && !d.published.some((x) => x.id === previous.id)
        ? d
        : publish
          ? { ...d, published: put(d.published, story), drafts: d.drafts.filter((x) => x.id !== story.id) }
          : { ...d, drafts: put(d.drafts, story), published: d.published.filter((x) => x.id !== story.id) },
    );
    notice(publish ? (isPublished ? "تغییرات سفرنامه ذخیره شد." : "سفرنامه منتشر شد.") : "پیش‌نویس ذخیره شد.");
    setSaved(snapshot);
    if (publish) router.push("/travelogues/" + story.id);
  }

  const checklist = [
    { label: "عنوان سفرنامه", done: !!title.trim(), required: true },
    { label: "شهر یا منطقه", done: !!city.trim(), required: true },
    { label: "خاطرات روزانه", done: journal.some((entry) => !!entry.text.trim()), required: false },
    { label: "کاور اختصاصی", done: customCover, required: false },
    { label: "عکس در آلبوم", done: photos.length > 0, required: false },
  ];
  const ready = checklist.filter((c) => c.required).every((c) => c.done);

  return (
    <div className="wrap page">
      <Heading eyebrow="دفتر سفر" title="ویرایش سفرنامه" description="پیش‌نویس سفر را مرور کن، با پیش‌نمایش ببین چطور دیده می‌شود و هر زمان آماده بودی منتشر کن.">
        <div className={st.status}>
          <span className={`${st.pill} ${isPublished ? st.pillLive : ""}`}>{isPublished ? "منتشرشده" : "پیش‌نویس"}</span>
          {dirty && <span className={st.dirty}>تغییرات ذخیره‌نشده</span>}
        </div>
      </Heading>

      <div className={st.layout}>
        <div className={st.col}>
          <form
            className={st.form}
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              save(true);
            }}
          >
            {/* ۱ — اطلاعات اصلی */}
            <section className={st.card}>
              <header className={st.cardHead}>
                <span className={st.step}>۱</span>
                <div>
                  <h2>اطلاعات اصلی</h2>
                  <p>عنوان و منطقه‌ای که سفرنامه دربارهٔ آن است.</p>
                </div>
              </header>
              <div className={st.twoCol}>
                <div className={st.field}>
                  <label htmlFor="f-title">عنوان سفرنامه</label>
                  <input
                    id="f-title"
                    value={title}
                    maxLength={100}
                    aria-invalid={errors.title || undefined}
                    onChange={(e) => {
                      T(e.target.value);
                      if (errors.title) setErrors((x) => ({ ...x, title: false }));
                    }}
                    placeholder="مثلاً: سه روز میان ابرهای ماسال"
                  />
                  <div className={st.meta}>
                    {errors.title ? <span className={st.err}>عنوان را وارد کن.</span> : <span />}
                    <small>{fa(title.length)} / {fa(100)}</small>
                  </div>
                </div>
                <div className={st.field}>
                  <label htmlFor="f-city">منطقه سفرنامه</label>
                  <input
                    id="f-city"
                    value={city}
                    maxLength={50}
                    aria-invalid={errors.city || undefined}
                    onChange={(e) => {
                      C(e.target.value);
                      if (errors.city) setErrors((x) => ({ ...x, city: false }));
                    }}
                    placeholder="مثلاً: فارس"
                  />
                  {errors.city && <span className={st.err}>منطقه سفرنامه را وارد کن.</span>}
                </div>
              </div>
            </section>

            {/* ۲ — کاور */}
            <section className={st.card}>
              <header className={st.cardHead}>
                <span className={st.step}>۲</span>
                <div>
                  <h2>تصویر کاور</h2>
                  <p>اولین چیزی که خواننده می‌بیند. تصویر افقی بهترین نتیجه را می‌دهد.</p>
                </div>
              </header>
              <div
                className={`${st.cover} ${dragging ? st.coverDrag : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
              >
                <Photo src={image} alt="کاور سفرنامه" eager />
                <div className={st.coverShade} />
                <span className={st.coverBadge}>{customCover ? "کاور اختصاصی" : "کاور پیش‌فرض"}</span>
                {dragging && <div className={st.dropHint}>تصویر را اینجا رها کن</div>}
                <div className={st.coverActions}>
                  <label className={st.solid}>
                    <Ico name="upload" size={16} />
                    {customCover ? "تغییر کاور" : "انتخاب کاور"}
                    <input
                      className={st.sr}
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const input = e.currentTarget;
                        uploadCover(input.files?.[0]);
                        input.value = "";
                      }}
                    />
                  </label>
                  {customCover && (
                    <button type="button" className={st.ghost} onClick={() => P("masal")}>
                      <Ico name="trash" size={16} />
                      حذف کاور
                    </button>
                  )}
                </div>
              </div>
              <small className={st.hint}>فایل را بکش و رها کن یا از دکمه انتخاب کن · حداکثر ۱٫۲ مگابایت</small>
            </section>

            {/* ۳ — آلبوم */}
            <section className={st.card} aria-label="ویرایش تصاویر سفرنامه">
              <header className={st.cardHead}>
                <span className={st.step}>۳</span>
                <div>
                  <h2>آلبوم سفر</h2>
                  <p>عکس‌ها را اضافه، جایگزین یا حذف کن.</p>
                </div>
                <span className={st.counter}>{fa(photos.length)} / {fa(6)}</span>
              </header>
              <div className={st.grid}>
                {photos.map((url, i) => (
                  <div className={st.tile} key={i}>
                    <Photo src={url} alt={`عکس آلبوم ${fa(i + 1)}`} />
                    <span className={st.tileNum}>{fa(i + 1)}</span>
                    <div className={st.tileTools}>
                      <label className={st.tool} title="جایگزینی عکس">
                        <Ico name="swap" size={16} />
                        <span className={st.sr}>جایگزینی عکس {fa(i + 1)}</span>
                        <input
                          className={st.sr}
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const input = e.currentTarget;
                            readPhoto(input.files?.[0], (next) => setPhotos((old) => old.map((x, j) => (j === i ? next : x))));
                            input.value = "";
                          }}
                        />
                      </label>
                      <button type="button" className={st.tool} title="حذف عکس" aria-label={`حذف عکس ${fa(i + 1)}`} onClick={() => setPhotos((old) => old.filter((_, j) => j !== i))}>
                        <Ico name="trash" size={16} />
                      </button>
                    </div>
                  </div>
                ))}
                {photos.length < 6 && (
                  <label className={st.add}>
                    <Ico name="plus" size={22} />
                    <span>افزودن عکس</span>
                    <input
                      className={st.sr}
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const input = e.currentTarget;
                        readPhoto(input.files?.[0], (url) => setPhotos((old) => (old.length < 6 ? [...old, url] : old)));
                        input.value = "";
                      }}
                    />
                  </label>
                )}
              </div>
            </section>

            {/* ۴ — خاطرات روزانه */}
            {journal.length > 0 && (
              <section className={st.card}>
                <header className={st.cardHead}>
                  <span className={st.step}>۴</span>
                  <div>
                    <h2>خاطرات روزبه‌روز</h2>
                    <p>عنوان و متن هر خاطره را همین‌جا، کنار تصویر همان روز ویرایش کن.</p>
                  </div>
                </header>
                <ul className={st.days}>
                  {journal.map((entry, i) => (
                    <li className={st.journalCard} key={i}>
                      <div className={st.dayThumb}>
                        {entry.photo ? (
                          <>
                            <Photo src={entry.photo} alt={entry.title} />
                            <div className={st.tileTools}>
                              <label className={st.tool} title="جایگزینی عکس">
                                <Ico name="swap" size={16} />
                                <span className={st.sr}>جایگزینی عکس روز {fa(entry.day)}</span>
                                <input
                                  className={st.sr}
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => {
                                    const input = e.currentTarget;
                                    readPhoto(input.files?.[0], (url) => patchJournal(i, url));
                                    input.value = "";
                                  }}
                                />
                              </label>
                              <button type="button" className={st.tool} title="حذف عکس" aria-label={`حذف عکس روز ${fa(entry.day)}`} onClick={() => patchJournal(i)}>
                                <Ico name="trash" size={16} />
                              </button>
                            </div>
                          </>
                        ) : (
                          <label className={st.add}>
                            <Ico name="image" size={20} />
                            <span>افزودن عکس</span>
                            <input
                              className={st.sr}
                              type="file"
                              accept="image/*"
                              onChange={(e) => {
                                const input = e.currentTarget;
                                readPhoto(input.files?.[0], (url) => patchJournal(i, url));
                                input.value = "";
                              }}
                            />
                          </label>
                        )}
                      </div>
                      <div className={st.dayInfo}>
                        <span className={st.dayTag}>روز {fa(entry.day)}</span>
                        <label className={st.journalLabel} htmlFor={`journal-title-${i}`}>عنوان خاطره</label>
                        <input
                          id={`journal-title-${i}`}
                          className={st.journalTitleInput}
                          value={entry.title}
                          maxLength={100}
                          onChange={(e) => setJournal((old) => old.map((item, index) => index === i ? { ...item, title: e.target.value } : item))}
                          placeholder="مثلاً بازدید از باغ ارم"
                        />
                        <label className={st.journalLabel} htmlFor={`journal-text-${i}`}>متن خاطره</label>
                        <textarea
                          id={`journal-text-${i}`}
                          className={st.journalTextInput}
                          value={entry.text}
                          rows={4}
                          maxLength={3000}
                          onChange={(e) => setJournal((old) => old.map((item, index) => index === i ? { ...item, text: e.target.value } : item))}
                          placeholder="اتفاق‌ها، حس‌وحال و جزئیات این روز را بنویس…"
                        />
                        <small className={st.journalCount}>{fa(entry.text.length)} / {fa(3000)} نویسه</small>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* نوار عملیات */}
            <div className={st.bar}>
              <span className={st.barInfo}>
                {dirty ? <><i className={st.dot} />تغییرات ذخیره‌نشده</> : <><Ico name="check" size={16} />همه‌چیز ذخیره است</>}
              </span>
              <div className={st.barActions}>
                <button type="button" className="button secondary" onClick={() => setPreviewOpen(true)}>
                  <Ico name="eye" size={18} />
                  پیش‌نمایش
                </button>
                {!isPublished && (
                  <button type="button" className="button secondary" onClick={() => save(false)}>
                    ذخیره پیش‌نویس
                  </button>
                )}
                <button className="button">
                  {isPublished ? "ذخیره تغییرات" : "انتشار سفرنامه"}
                  <Ico name="arrow" size={18} />
                </button>
              </div>
            </div>
          </form>

          {/* بخش حساس */}
          <section className={st.danger} aria-label="عملیات حساس">
            <div>
              <h2>مدیریت سفرنامه</h2>
              <p>{isPublished ? "با لغو انتشار، سفرنامه از دید دیگران پنهان و به پیش‌نویس‌ها برگردانده می‌شود." : "این سفرنامه هنوز منتشر نشده و فقط برای خودت قابل مشاهده است."}</p>
            </div>
            <div className={st.dangerActions}>
              {isPublished && (
                <button type="button" className="button secondary" onClick={() => changeStatus("draft")}>
                  لغو انتشار
                </button>
              )}
              {confirmDelete ? (
                <span className={st.confirm}>
                  <b>این سفرنامه برای همیشه حذف شود؟</b>
                  <button type="button" className={st.delete} onClick={deleteStory}>بله، حذف شود</button>
                  <button type="button" className="button secondary" onClick={() => setConfirmDelete(false)}>انصراف</button>
                </span>
              ) : (
                <button type="button" className={st.deleteGhost} onClick={() => setConfirmDelete(true)}>
                  <Ico name="trash" size={16} />
                  حذف سفرنامه
                </button>
              )}
            </div>
          </section>
        </div>

        {/* ستون کناری: کارت زنده + چک‌لیست */}
        <aside className={st.aside}>
          <div className={st.mini}>
            <div className={st.miniCover}>
              <Photo src={image} alt="" />
              <span className={st.miniCity}><Ico name="pin" size={13} />{city.trim() || "شهر سفر"}</span>
            </div>
            <div className={st.miniBody}>
              <small>پیش‌نمایش کارت سفرنامه</small>
              <h3>{title.trim() || "عنوان سفرنامه"}</h3>
              <p>{journal.map((entry) => entry.text.trim()).filter(Boolean).join(" ").slice(0, 110) || "خاطرات روزانه را ویرایش کن تا خلاصه‌ای از آن‌ها اینجا نمایش داده شود."}{journal.map((entry) => entry.text.trim()).filter(Boolean).join(" ").length > 110 ? "…" : ""}</p>
              <div className={st.miniFoot}>
                <span>{author}</span>
                <span>{fa(photos.length)} عکس · {fa(journal.length)} روز</span>
              </div>
            </div>
            <button type="button" className={`button ${st.miniBtn}`} onClick={() => setPreviewOpen(true)}>
              <Ico name="eye" size={18} />
              پیش‌نمایش کامل صفحه
            </button>
          </div>
          <div className={st.check}>
            <h3>{ready ? "آمادهٔ انتشار است" : "برای انتشار کامل کن"}</h3>
            <ul>
              {checklist.map((c) => (
                <li key={c.label} className={c.done ? st.done : ""}>
                  <span className={st.tick}>{c.done && <Ico name="check" size={12} />}</span>
                  {c.label}
                  {!c.required && <small>اختیاری</small>}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>

      {previewOpen && <PreviewModal story={draftStory} avatar={avatar} onClose={closePreview} />}
    </div>
  );
}
