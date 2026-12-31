"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { fa, type Story } from "@/lib/data";
import { getCities, getPlaces } from "@/lib/places-api";
import { createStory, deleteStory, getStory, updateStory } from "@/lib/travelogues-api";
import { apiErrorMessage, useApiResource } from "@/lib/use-api-resource";
import { put, useStore } from "@/lib/state";
import { Action, Empty, Heading } from "@/components/ui";
import { Ico } from "./icons";
import { Photo, StoryView } from "./StoryView";
import st from "./Editor.module.css";

type Journal = NonNullable<Story["journal"]>;
type Errors = { title?: boolean; city?: boolean; body?: boolean };

export function Editor() {
  const params = useSearchParams(),
    { data, ready } = useStore();
  const id = params.get("id");
  const resource = useApiResource(ready && data.user && id ? `edit:${id}:${data.user.id}` : null, (signal) => getStory(id!, signal));
  const blank = useMemo<Story>(
    () => ({ id: "", title: "", city: "", author: data.user?.name || "", image: "masal", body: "", likes: 0, status: "draft" }),
    [data.user?.name],
  );
  const message = (text: string) => (
    <div className="wrap page">
      <Empty>{text}</Empty>
      <Action href={data.user ? "/profile?tab=stories" : "/login"}>{data.user ? "سفرنامه‌های من" : "ورود"}</Action>
    </div>
  );
  if (!ready) return message("در حال بارگذاری…");
  if (!data.user) return message("برای ساخت یا ویرایش سفرنامه وارد حساب شو.");
  if (!id) return <StoryForm key="new" previous={blank} />;
  if (resource.error) return message(resource.error);
  if (!resource.data) return message("در حال دریافت سفرنامه…");
  if (!resource.data.isOwner) return message("فقط نویسنده می‌تواند این سفرنامه را ویرایش کند.");
  return <StoryForm key={resource.data.id} previous={resource.data} />;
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
    { data, acceptServerData, notice } = useStore();
  const [title, T] = useState(previous.title || ""),
    [cityId, C] = useState<number | null>(previous.cityId ?? null),
    [startDate, setStartDate] = useState(previous.startDate || ""),
    [endDate, setEndDate] = useState(previous.endDate || ""),
    [body, setBody] = useState(previous?.body || ""),
    [image, P] = useState(previous?.image || "masal"),
    [photos, setPhotos] = useState<string[]>(previous.photos || []),
    [journal, setJournal] = useState<Journal>(previous.journal || []);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [dragging, setDragging] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const cities = useApiResource("editor-cities", (signal) => getCities(undefined, signal));
  const placeList = useApiResource("editor-places", (signal) => getPlaces({}, signal));
  const places = placeList.data || [];
  const city = cities.data?.find((c) => c.city_id === cityId)?.name || (cityId === previous.cityId ? previous.city : "");

  const snapshot = JSON.stringify({ title, cityId, body, image, photos, journal, startDate, endDate });
  const [saved, setSaved] = useState(snapshot);
  const dirty = snapshot !== saved;
  const isPublished = previous.status === "published";
  const customCover = image !== "masal";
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
    () => ({ ...previous, title: title.trim(), city, body: body.trim(), image, photos, journal, author }),
    [previous, title, city, body, image, photos, journal, author],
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

  function patchStop(index: number, patch: Partial<Journal[number]>) {
    setJournal((old) => old.map((j, i) => (i === index ? { ...j, ...patch } : j)));
  }
  async function persist(status: "draft" | "published", leave: boolean) {
    const input = {
      title: title.trim(), body: body.trim(), cityId, place: null, image, status,
      startDate: startDate || null, endDate: endDate || null, photos, journal,
    };
    if (JSON.stringify(input).length > 8_500_000) return notice("حجم عکس‌های جدید زیاد است؛ چند عکس را جداگانه ذخیره کن.");
    setBusy(true);
    try {
      const story = previous.id ? await updateStory(previous.id, input) : await createStory(input);
      acceptServerData((d) => ({
        ...d,
        drafts: status === "draft" ? put(d.drafts, story) : d.drafts.filter((x) => x.id !== story.id),
        published: status === "published" ? put(d.published, story) : d.published.filter((x) => x.id !== story.id),
      }));
      // سرور آدرس عکس‌های تازه را برمی‌گرداند؛ فرم با همان مقادیر هماهنگ می‌شود.
      const next = { image: story.image, photos: story.photos || [], journal: story.journal || [] };
      P(next.image);
      setPhotos(next.photos);
      setJournal(next.journal);
      setSaved(JSON.stringify({ title, cityId, body, image: next.image, photos: next.photos, journal: next.journal, startDate, endDate }));
      notice(status === "published" ? "سفرنامه منتشر و ذخیره شد." : "پیش‌نویس خصوصی ذخیره شد.");
      if (leave) router.push("/travelogues/" + encodeURIComponent(story.id));
      else if (!previous.id) router.replace("/travelogues/edit?id=" + encodeURIComponent(story.id));
    } catch (error) {
      notice(apiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  async function removeStory() {
    setBusy(true);
    try {
      await deleteStory(previous.id);
      acceptServerData((d) => ({
        ...d,
        drafts: d.drafts.filter((x) => x.id !== previous.id),
        published: d.published.filter((x) => x.id !== previous.id),
      }));
      notice("سفرنامه حذف شد.");
      router.push("/profile?tab=stories");
    } catch (error) {
      notice(apiErrorMessage(error));
      setBusy(false);
    }
  }
  function save(publish: boolean) {
    if (busy) return;
    if (publish) {
      const next: Errors = { title: !title.trim(), city: !cityId, body: !body.trim() && !journal.some((j) => j.text.trim()) };
      if (next.title || next.city || next.body) {
        setErrors(next);
        notice("عنوان، شهر و متن دست‌کم یک خاطره را کامل کن.");
        document.getElementById(next.title ? "f-title" : next.city ? "f-city" : "add-memory")?.focus();
        return;
      }
    }
    setErrors({});
    persist(publish ? "published" : "draft", publish);
  }

  const checklist = [
    { label: "عنوان سفرنامه", done: !!title.trim(), required: true },
    { label: "شهر یا منطقه", done: !!cityId, required: true },
    { label: "خاطرات سفر", done: !!body.trim() || journal.some((j) => !!j.text.trim()), required: true },
    { label: "کاور اختصاصی", done: customCover, required: false },
    { label: "عکس در آلبوم", done: photos.length > 0, required: false },
  ];
  const ready = checklist.filter((c) => c.required).every((c) => c.done);

  return (
    <div className="wrap page">
      <Heading eyebrow="دفتر سفر" title={previous.id ? "ویرایش سفرنامه" : "سفرنامهٔ تازه"} description="پیش‌نویس سفر را مرور کن، با پیش‌نمایش ببین چطور دیده می‌شود و هر زمان آماده بودی منتشر کن.">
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
                  <p>عنوان و مکانی که سفرنامه دربارهٔ آن است.</p>
                </div>
              </header>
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
              <div className={st.twoCol}>
                <div className={st.field}>
                  <label htmlFor="f-city">شهر یا منطقه</label>
                  <select
                    id="f-city"
                    value={cityId ?? ""}
                    aria-invalid={errors.city || undefined}
                    onChange={(e) => {
                      C(e.target.value ? Number(e.target.value) : null);
                      if (errors.city) setErrors((x) => ({ ...x, city: false }));
                    }}
                  >
                    <option value="">انتخاب شهر مقصد</option>
                    {cities.data?.map((c) => (
                      <option key={c.city_id} value={c.city_id}>{c.name} · {c.province_name}</option>
                    ))}
                  </select>
                  {errors.city && <span className={st.err}>شهر یا منطقه را وارد کن.</span>}
                </div>
              </div>
              <div className={st.twoCol}>
                <div className={st.field}>
                  <label htmlFor="f-start">تاریخ شروع سفر</label>
                  <input id="f-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                </div>
                <div className={st.field}>
                  <label htmlFor="f-end">تاریخ پایان سفر</label>
                  <input id="f-end" type="date" value={endDate} min={startDate || undefined} onChange={(e) => setEndDate(e.target.value)} />
                </div>
              </div>
            </section>

            {/* ۲ — دربارهٔ سفر */}
            <section className={st.card}>
              <header className={st.cardHead}>
                <span className={st.step}>۲</span>
                <div>
                  <h2>دربارهٔ این سفر</h2>
                  <p>نظرت، حال‌وهوای سفر، پیشنهادها و هر چیزی که دوست داری بگویی.</p>
                </div>
              </header>
              <div className={st.field}>
                <label htmlFor="f-body">توضیحات و نظر من</label>
                <textarea id="f-body" value={body} rows={7} maxLength={10000} onChange={(e) => setBody(e.target.value)} placeholder="این سفر برایم چطور بود؟ به دیگران چه پیشنهادی دارم؟" />
                <div className={st.meta}><span /><small>{fa(body.length)} / {fa(10000)}</small></div>
              </div>
            </section>

            {/* ۳ — کاور */}
            <section className={st.card}>
              <header className={st.cardHead}>
                <span className={st.step}>۳</span>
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

            {/* ۴ — آلبوم */}
            <section className={st.card} aria-label="ویرایش تصاویر سفرنامه">
              <header className={st.cardHead}>
                <span className={st.step}>۴</span>
                <div>
                  <h2>آلبوم سفر</h2>
                  <p>عکس‌ها را اضافه، جایگزین یا حذف کن · هر عکس تا ۳۰۰ کیلوبایت.</p>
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

            {/* ۵ — خاطرات روزانه */}
            <section className={st.card} aria-label="خاطرات سفر">
              <header className={st.cardHead}>
                <span className={st.step}>۵</span>
                <div>
                  <h2>خاطرات روزبه‌روز</h2>
                  <p>هر جایی را که دیدی انتخاب کن و خاطره‌اش را بنویس؛ همین‌ها مکان‌های سفرنامه می‌شوند.</p>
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
                              <span className={st.sr}>جایگزینی عکس خاطره {fa(i + 1)}</span>
                              <input className={st.sr} type="file" accept="image/*" onChange={(e) => {
                                const input = e.currentTarget;
                                readPhoto(input.files?.[0], (url) => patchJournal(i, url));
                                input.value = "";
                              }} />
                            </label>
                            <button type="button" className={st.tool} aria-label="حذف عکس" onClick={() => patchJournal(i)}>
                              <Ico name="trash" size={16} />
                            </button>
                          </div>
                        </>
                      ) : (
                        <label className={st.add}>
                          <Ico name="image" size={20} />
                          <span>افزودن عکس</span>
                          <input className={st.sr} type="file" accept="image/*" onChange={(e) => {
                            const input = e.currentTarget;
                            readPhoto(input.files?.[0], (url) => patchJournal(i, url));
                            input.value = "";
                          }} />
                        </label>
                      )}
                    </div>
                    <div className={st.dayInfo}>
                      <label className={st.journalLabel} htmlFor={`journal-day-${i}`}>روز سفر</label>
                      <input id={`journal-day-${i}`} type="number" min={1} max={60} className={st.journalTitleInput} value={entry.day}
                        onChange={(e) => patchStop(i, { day: Math.min(60, Math.max(1, Number(e.target.value) || 1)) })} />
                      <label className={st.journalLabel} htmlFor={`journal-place-${i}`}>مکان بازدیدشده</label>
                      <select id={`journal-place-${i}`} className={st.journalTitleInput} value={entry.placeId || ""}
                        onChange={(e) => {
                          const found = places.find((p) => p.id === e.target.value);
                          patchStop(i, { placeId: found?.id || null, placeName: found?.title || null, title: !entry.title || entry.title === entry.placeName ? found?.title || "" : entry.title });
                        }}>
                        <option value="">جایی خارج از فهرست</option>
                        {places.map((p) => <option key={p.id} value={p.id}>{p.title} · {p.city}</option>)}
                      </select>
                      <label className={st.journalLabel} htmlFor={`journal-title-${i}`}>عنوان خاطره</label>
                      <input id={`journal-title-${i}`} className={st.journalTitleInput} value={entry.title} maxLength={200}
                        onChange={(e) => patchStop(i, { title: e.target.value })} placeholder="مثلاً بازدید از باغ ارم" />
                      <label className={st.journalLabel} htmlFor={`journal-text-${i}`}>متن خاطره</label>
                      <textarea id={`journal-text-${i}`} className={st.journalTextInput} value={entry.text} rows={4} maxLength={20000}
                        onChange={(e) => patchStop(i, { text: e.target.value })} placeholder="اتفاق‌ها، حس‌وحال و جزئیات را بنویس…" />
                      <button type="button" className="button secondary" onClick={() => setJournal((old) => old.filter((_, j) => j !== i))}>حذف خاطره</button>
                    </div>
                  </li>
                ))}
              </ul>
              {journal.length < 60 && (
                <button id="add-memory" type="button" className="button secondary" onClick={() => setJournal((old) => [...old, { day: old.at(-1)?.day || 1, title: "", text: "" }])}>
                  <Ico name="plus" size={16} />
                  افزودن خاطره
                </button>
              )}
            </section>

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
                  <button type="button" className="button secondary" disabled={busy} onClick={() => save(false)}>
                    ذخیره پیش‌نویس
                  </button>
                )}
                <button className="button" disabled={busy}>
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
                <button type="button" className="button secondary" disabled={busy} onClick={() => persist("draft", false)}>
                  لغو انتشار
                </button>
              )}
              {!previous.id ? null : confirmDelete ? (
                <span className={st.confirm}>
                  <b>این سفرنامه برای همیشه حذف شود؟</b>
                  <button type="button" className={st.delete} disabled={busy} onClick={removeStory}>بله، حذف شود</button>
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
              <span className={st.miniCity}><Ico name="pin" size={13} />{city || "شهر سفر"}</span>
            </div>
            <div className={st.miniBody}>
              <small>پیش‌نمایش کارت سفرنامه</small>
              <h3>{title.trim() || "عنوان سفرنامه"}</h3>
              <p>{(body || journal.map((j) => j.text).join(" ")).trim().slice(0, 110) || "خاطراتت را بنویس تا خلاصه‌اش اینجا دیده شود."}</p>
              <div className={st.miniFoot}>
                <span>{author}</span>
                <span>{fa(photos.length)} عکس · {fa(new Set(journal.map((j) => j.day)).size)} روز</span>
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
