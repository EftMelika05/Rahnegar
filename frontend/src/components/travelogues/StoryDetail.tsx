'use client';
import Link from 'next/link';
import st from './StoryDetail.module.css';
import { type Story } from '@/lib/data';
import { Action, Comments, Like, Save } from '@/components/ui';
import { useStore } from '@/lib/state';
import { StoryView } from './StoryView';

export function StoryDetail({ story: s }: { story: Story }) {
  const { data } = useStore();
  // دکمهٔ ویرایش فقط برای سفرنامه‌های منتشرشدهٔ خود کاربر نمایش داده می‌شود
  const owner = data.published.some((p) => p.id === s.id);
  const avatar = data.user?.avatar && data.user.name === s.author ? data.user.avatar : undefined;
  return (
    <div className={`wrap page ${st.root}`}>
      <Link className="back" href="/explore">بازگشت به اکسپلور</Link>
      <StoryView
        story={s}
        avatar={avatar}
        editHref={owner ? '/travelogues/edit?id=' + encodeURIComponent(s.id) : undefined}
        actions={<><Save id={'story:' + s.id} /><Like story={s} /></>}
      />
      {s.plan && s.status !== 'draft' && (
        <aside className={st.cta}>
          <div>
            <h2>برنامهٔ این سفر را خودت اجرا کن</h2>
            <p>همین مسیر و برنامه را به‌عنوان نقطهٔ شروع سفر خودت باز کن و هر چه خواستی تغییرش بده.</p>
          </div>
          <Action href={'/builder?plan=shared-' + encodeURIComponent(s.id)}>استفاده از برنامه این سفر</Action>
        </aside>
      )}
      <div className={st.comments}><Comments id={'story:' + s.id} /></div>
    </div>
  );
}
