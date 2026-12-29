"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { apiRequest } from "@/lib/api-client";
import { csrfRequest } from "@/lib/auth-api";
import { fa } from "@/lib/data";
import { formatDate } from "@/lib/jalali";
import { useStore } from "@/lib/state";
import { apiErrorMessage, useApiResource } from "@/lib/use-api-resource";
import { ApiStatus } from "../ui/ApiStatus";
import s from "./PlaceReviews.module.css";

const LABELS = ["", "ضعیف", "معمولی", "خوب", "خیلی خوب", "عالی"];
const Star = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 3.2l2.7 5.5 6 .9-4.35 4.2 1.05 6L12 17l-5.4 2.8 1.05-6L3.3 9.6l6-.9z" />
  </svg>
);
const Stars = ({ value }: { value: number }) => (
  <span className={s.readonly} role="img" aria-label={`${fa(value)} از ۵`}>
    {[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= value ? s.on : undefined}><Star /></i>)}
  </span>
);

type Review = { review_id: number; rating: number | null; review_text: string; created_at: string; full_name: string; is_owner: boolean };
export type ReviewStats = { average_rating: number | null; review_count: number };
type Page = ReviewStats & { reviews: Review[]; my_review: Review | null; page: number; total_pages: number };

export function PlaceReviews({ placeId, onStats }: { placeId: string; onStats: (s: ReviewStats) => void }) {
  const { data, ready, notice } = useStore();
  const [page, setPage] = useState(1);
  const resource = useApiResource(`reviews:${placeId}:${page}:${data.user?.id || ""}`, (signal) =>
    apiRequest<Page>(`places/${placeId}/reviews`, { params: { page }, signal }),
  );
  const result = resource.data;
  const mine = result?.my_review;
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (result) onStats({ average_rating: result.average_rating, review_count: result.review_count });
  }, [result, onStats]);

  async function send(method: "POST" | "PATCH" | "DELETE") {
    setBusy(true);
    setError("");
    try {
      const url = `places/${placeId}/reviews` + (method === "POST" ? "" : `/${mine!.review_id}`);
      const response = await csrfRequest<{ message: string }>(method, url,
        method === "DELETE" ? undefined : { rating, review_text: text.trim() });
      notice(response.message);
      setEditing(false);
      setRating(0);
      setText("");
      setPage(1);
      resource.retry();
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!rating) return setError("امتیاز خود را انتخاب کن.");
    if (text.trim().length < 3) return setError("متن نظر باید حداقل ۳ نویسه باشد.");
    send(mine ? "PATCH" : "POST");
  }

  return (
    <section className="panel comments">
      <h2>دیدگاه‌ها {result && <small>({fa(result.review_count)})</small>}</h2>
      <ApiStatus loading={resource.loading} error={resource.error} retry={resource.retry} />
      {result?.reviews.map((r) => (
        <div className="comment" key={r.review_id}>
          <strong>{r.full_name}</strong>
          <p style={{ whiteSpace: "pre-wrap" }}>{r.review_text}</p>
          {r.rating ? <><Stars value={r.rating} />{" "}</> : null}
          <small>{formatDate(r.created_at)}</small>
        </div>
      ))}
      {result && !result.reviews.length && <p>هنوز دیدگاهی ثبت نشده است.</p>}
      {result && result.total_pages > 1 && (
        <p>
          <button type="button" className="button secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>جدیدتر</button>{" "}
          <button type="button" className="button secondary" disabled={page >= result.total_pages} onClick={() => setPage(page + 1)}>قدیمی‌تر</button>
        </p>
      )}
      {ready && !data.user && <p className="muted"><Link href="/login">برای ثبت دیدگاه وارد حساب شو.</Link></p>}
      {data.user && result && mine && !editing && (
        <p>
          <button type="button" className="button secondary" onClick={() => { setRating(mine.rating || 0); setText(mine.review_text); setEditing(true); }}>ویرایش نظر من</button>{" "}
          <button type="button" className="button secondary" disabled={busy} onClick={() => window.confirm("نظر شما حذف شود؟") && send("DELETE")}>حذف نظر من</button>
        </p>
      )}
      {data.user && result && (!mine || editing) && (
        <form onSubmit={submit} noValidate style={{ display: "grid", gap: 10 }}>
          <fieldset className={s.picker}>
            <legend>امتیاز شما</legend>
            <div className={s.row}>
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n} className={n <= rating ? s.on : undefined} title={LABELS[n]}>
                  <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} />
                  <span className={s.sr}>{fa(n)} ستاره، {LABELS[n]}</span>
                  <Star />
                </label>
              ))}
              <span className={s.caption}>{rating ? LABELS[rating] : "روی ستاره‌ها بزن"}</span>
            </div>
          </fieldset>
          <textarea aria-label="متن نظر" rows={4} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} placeholder="تجربه‌ات از این مکان…" />
          <div>
            <button className="button" disabled={busy}>{busy ? "در حال ثبت…" : mine ? "ذخیره تغییرات" : "ثبت نظر"}</button>{" "}
            {editing && <button type="button" className="button secondary" onClick={() => setEditing(false)}>انصراف</button>}
          </div>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
