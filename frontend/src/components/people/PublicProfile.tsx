'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { stories as sampleStories, fa, type Story } from '@/lib/data';
import { publicPlans } from '@/lib/planner';
import { useStore } from '@/lib/state';
import { Empty, PlanCard, StoryCard } from '@/components/ui';
import styles from './PublicProfile.module.css';

export function PublicProfile({ name }: { name: string }) {
  const { data, ready } = useStore();
  const normalizedName = name.trim();
  const profileUser = data.user?.name === normalizedName || data.user?.username === normalizedName
    ? data.user
    : null;

  const authoredStories = useMemo(() => {
    const combined = [...data.published, ...sampleStories];
    return combined.filter((story, index, list) =>
      (story.author === normalizedName || story.author === profileUser?.name) &&
      story.status !== 'draft' &&
      list.findIndex(item => item.id === story.id) === index
    );
  }, [data.published, normalizedName, profileUser?.name]);

  const authoredPlans = publicPlans(authoredStories);

  return (
    <main className={`wrap page ${styles.publicProfile}`} dir="rtl">
      <Link className={styles.backLink} href="/explore">بازگشت به اکسپلور</Link>

      <section className={styles.profileHeader}>
        <div className={styles.avatar}>
          {profileUser?.avatar
            ? <img src={profileUser.avatar} alt={`تصویر پروفایل ${normalizedName}`} />
            : <span>{normalizedName.charAt(0) || 'م'}</span>}
        </div>
        <div className={styles.profileIdentity}>
          <span className={styles.eyebrow}>مسافر ره‌نگار</span>
          <h1>{profileUser?.name || normalizedName}</h1>
          {profileUser?.username && <p className={styles.username} dir="ltr">@{profileUser.username}</p>}
          <p className={styles.bio}>{profileUser?.bio?.trim() || 'علاقه‌مند به سفر، کشف مقصدهای تازه و ثبت تجربه‌ها.'}</p>
        </div>
      </section>

      <section className={styles.stats} aria-label="آمار پروفایل">
        <div><strong>{ready ? fa(authoredStories.length) : '—'}</strong><span>سفرنامه منتشرشده</span></div>
        <div><strong>{ready ? fa(authoredPlans.length) : '—'}</strong><span>پلن عمومی</span></div>
      </section>

      <section className={styles.contentSection}>
        <div className={styles.sectionHeading}>
          <div><h2>سفرنامه‌ها</h2><p>روایت‌هایی که این مسافر با دیگران به اشتراک گذاشته است.</p></div>
          <span>{fa(authoredStories.length)} مورد</span>
        </div>
        {authoredStories.length
          ? <div className="grid">{authoredStories.map((story: Story) => <StoryCard key={story.id} story={story}/>)}</div>
          : <Empty>هنوز سفرنامه‌ای منتشر نکرده است.</Empty>}
      </section>

      <section className={styles.contentSection}>
        <div className={styles.sectionHeading}>
          <div><h2>پلن‌های عمومی</h2><p>برنامه‌های سفری که همراه سفرنامه‌ها منتشر شده‌اند.</p></div>
          <span>{fa(authoredPlans.length)} مورد</span>
        </div>
        {authoredPlans.length
          ? <div className="grid">{authoredPlans.map(plan => <PlanCard key={plan.id} plan={plan}/>)}</div>
          : <Empty>پلن عمومی برای نمایش وجود ندارد.</Empty>}
      </section>
    </main>
  );
}
