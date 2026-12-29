"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { apiRequest } from "@/lib/api-client";
import { csrfRequest } from "@/lib/auth-api";
import { fa } from "@/lib/data";
import { formatDate } from "@/lib/jalali";
import { useStore } from "@/lib/state";
import { apiErrorMessage, useApiResource } from "@/lib/use-api-resource";
import { ApiStatus } from "../ui/ApiStatus";

type Comment = { id: number; name: string; body: string; created_at: string; can_delete: boolean };

export function StoryComments({ slug }: { slug: string }) {
  const { data, ready } = useStore();
  const path = `travelogues/${encodeURIComponent(slug)}/comments`;
  const resource = useApiResource(`comments:${slug}:${data.user?.id || ""}`, (signal) =>
    apiRequest<{ comments: Comment[] }>(path, { signal }),
  );
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const comments = resource.data?.comments;

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await action();
      resource.retry();
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    if (text.trim().length < 2) return setError("متن دیدگاه را بنویس.");
    run(async () => {
      await csrfRequest("POST", path, { body: text.trim() });
      setText("");
    });
  }

  return (
    <section className="panel comments">
      <h2>دیدگاه‌ها {comments && <small>({fa(comments.length)})</small>}</h2>
      <ApiStatus loading={resource.loading} error={resource.error} retry={resource.retry} />
      {comments?.map((c) => (
        <div className="comment" key={c.id}>
          <strong>{c.name}</strong>
          <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{c.body}</p>
          <small>{formatDate(c.created_at)}</small>
          {c.can_delete && (
            <button type="button" className="button secondary" disabled={busy} style={{ marginInlineStart: 10 }}
              onClick={() => window.confirm("این دیدگاه حذف شود؟") && run(() => csrfRequest("DELETE", `${path}/${c.id}`))}>
              حذف
            </button>
          )}
        </div>
      ))}
      {comments && !comments.length && <p>هنوز دیدگاهی ثبت نشده است.</p>}
      {data.user ? (
        <form onSubmit={submit} noValidate style={{ display: "grid", gap: 10 }}>
          <textarea aria-label="متن دیدگاه" rows={3} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} placeholder="نظرت دربارهٔ این سفرنامه…" />
          <button className="button" disabled={busy} style={{ justifySelf: "start" }}>ثبت دیدگاه</button>
        </form>
      ) : (
        ready && <p className="muted"><Link href="/login">برای ثبت دیدگاه وارد حساب شو.</Link></p>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
