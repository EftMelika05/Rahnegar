'use client';
import Link from 'next/link';
import st from './StoryDetail.module.css';
import { type Story } from '@/lib/data';
import { Action, Like, Save } from '@/components/ui';
import { StoryComments } from './StoryComments';
import { useStore } from '@/lib/state';
import { StoryView } from './StoryView';

export function StoryDetail({ story: s }: { story: Story }) {
  const { data, notice } = useStore();
  // دکمهٔ ویرایش فقط برای سفرنامه‌های منتشرشدهٔ خود کاربر نمایش داده می‌شود
  const owner = !!s.isOwner;
  async function share() {
    const url = window.location.origin + '/travelogues/' + encodeURIComponent(s.id);
    try {
      if (navigator.share) await navigator.share({ title: s.title, url });
      else {
        await navigator.clipboard.writeText(url);
        notice('لینک سفرنامه کپی شد.');
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') notice('لینک: ' + url);
    }
  }
  const avatar = data.user?.avatar && data.user.name === s.author ? data.user.avatar : undefined;
  return (
    <div className={`wrap page ${st.root}`}>
      <Link className="back" href="/explore">بازگشت به اکسپلور</Link>
      <StoryView
        story={s}
        avatar={avatar}
        editHref={owner ? '/travelogues/edit?id=' + encodeURIComponent(s.id) : undefined}
        actions={<><Save id={'story:' + s.id} /><Like story={s} />{s.status === 'published' && <button type="button" className="button secondary" onClick={share}>اشتراک‌گذاری</button>}</>}
      />
      {s.planId && s.status !== 'draft' && (
        <aside className={st.cta}>
          <div>
            <h2>برنامهٔ این سفر را خودت اجرا کن</h2>
            <p>همین مسیر و برنامه را به‌عنوان نقطهٔ شروع سفر خودت باز کن و هر چه خواستی تغییرش بده.</p>
          </div>
          <Action href={'/builder?plan=' + encodeURIComponent(s.planId)}>استفاده از برنامه این سفر</Action>
        </aside>
      )}
      <div className={st.comments}><StoryComments slug={s.id} /></div>
    </div>
  );
}
