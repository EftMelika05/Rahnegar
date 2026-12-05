'use client';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { ArrowLeft, Bookmark, MapPin, NotebookPen, Plus, UserRound, CheckCircle2, PlayCircle, Pencil, CalendarDays, Camera, Mail, Phone, LockKeyhole, AtSign, Save, X } from 'lucide-react';
import { fa, places, plans, type Plan, type Story } from '@/lib/data';
import { useStore } from '@/lib/state';
import { Action, Empty, Heading, PlaceCard, PlanCard, StoryCard } from '@/components/ui';
import { publicPlans } from '@/lib/planner';
import s from './Profile.module.css';

const mainTabs = [
  { id: 'account', label: 'اطلاعات حساب', icon: UserRound },
  { id: 'saved', label: 'ذخیره‌ها', icon: Bookmark },
  { id: 'plans', label: 'پلن‌کارت‌ها', icon: CalendarDays },
  { id: 'stories', label: 'سفرنامه‌ها', icon: NotebookPen },
] as const;

export function Profile() {
  const { data, ready, update, notice } = useStore();
  const [tab, setTab] = useState<(typeof mainTabs)[number]['id']>('account');
  const [planTab, setPlanTab] = useState<'active' | 'finished'>('active');
  const [accountEditing, setAccountEditing] = useState(false);
  const savedPlaces = places.filter(p => data.saved.includes(`place:${p.id}`));
  const savedPlans = [...plans, ...publicPlans(data.published), ...data.custom]
    .filter((p, i, list) => data.saved.includes(`plan:${p.id}`) && list.findIndex(x => x.id === p.id) === i);
  const savedStories = [...data.published, ...data.drafts]
    .filter((story, i, list) => data.saved.includes(`story:${story.id}`) && list.findIndex(x => x.id === story.id) === i);
  const activePlan = data.active?.plan ? [data.active.plan] : [];
  const finishedPlans = data.history.filter(t => !!t.finished).map(t => t.plan)
    .filter((p, i, list) => list.findIndex(x => x.id === p.id) === i);
  const authoredStories = data.published;
  const drafts = data.drafts;

  const scrollRow = <T,>(items: T[], render: (item: T) => ReactNode, empty: string) =>
    items.length ? <div className={s.horizontalRow}>{items.map((item, index) => <div className={s.horizontalCard} key={(item as any).id || index}>{render(item)}</div>)}</div> : <div className={s.rowEmpty}>{empty}</div>;

  return (
    <main className={`wrap page ${s.profile}`} dir="rtl">
      <Heading eyebrow="حساب کاربری" title={data.user?.name || 'پروفایل مسافر'} description={data.user?.bio || 'ذخیره‌ها، مسیرها و روایت‌های سفر خودت را در یک‌جا ببین.'}>
        {!data.user && <Action href="/auth">ورود / ثبت‌نام</Action>}
      </Heading>

      <nav className={s.mainTabs} aria-label="بخش‌های پروفایل">
        {mainTabs.map(({ id, label, icon: Icon }) => (
          <button key={id} className={tab === id ? s.selectedTab : ''} aria-pressed={tab === id} onClick={() => setTab(id)}>
            <Icon size={18} strokeWidth={1.8} /> <span>{label}</span>
          </button>
        ))}
      </nav>

      {!ready ? <Empty>در حال بارگذاری اطلاعات پروفایل…</Empty> : (
        <>
          {tab === 'account' && (
            <section className={s.accountSection}>
              {data.user ? (
                <>
                  <div className={s.accountTop}>
                    <div className={s.accountIntro}>
                      <div className={s.avatarWrap}>
                        {data.user.avatar
                          ? <img className={s.profileAvatar} src={data.user.avatar} alt="عکس پروفایل" />
                          : <span className={s.accountAvatar}><UserRound size={28}/></span>}
                        {accountEditing && (
                          <label className={s.avatarChange} title="تغییر عکس پروفایل">
                            <Camera size={16}/>
                            <input type="file" accept="image/*" aria-label="انتخاب عکس پروفایل" onChange={e => {
                              const file = e.currentTarget.files?.[0];
                              if (!file) return;
                              if (!file.type.startsWith('image/')) { notice('لطفاً یک فایل تصویری انتخاب کن.'); return; }
                              if (file.size > 3 * 1024 * 1024) { notice('حجم عکس باید کمتر از ۳ مگابایت باشد.'); return; }
                              const reader = new FileReader();
                              reader.onload = () => {
                                const user = {...data.user!, avatar: String(reader.result)};
                                if (sessionStorage.getItem('gashta-session-only')) sessionStorage.setItem('gashta-user', JSON.stringify(user));
                                update(d => ({...d, user}));
                                notice('عکس پروفایل تغییر کرد.');
                              };
                              reader.readAsDataURL(file);
                            }}/>
                          </label>
                        )}
                      </div>
                      <div>
                        <h2>اطلاعات حساب</h2>
                        <p>اطلاعات شخصی و راه‌های ارتباطی حسابت را مدیریت کن.</p>
                      </div>
                    </div>
                    {!accountEditing ? (
                      <button type="button" className={s.editAccountButton} onClick={() => setAccountEditing(true)}><Pencil size={16}/> ویرایش اطلاعات</button>
                    ) : (
                      <span className={s.editingHint}>حالت ویرایش</span>
                    )}
                  </div>

                  <form key={accountEditing ? 'account-edit' : 'account-view'} className={s.accountDetails} onSubmit={e => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    const name = String(f.get('name') || '').trim();
                    const bio = String(f.get('bio') || '').trim();
                    const username = String(f.get('username') || '').trim();
                    const email = String(f.get('email') || '').trim();
                    const mobile = String(f.get('mobile') || '').trim();
                    if (!name) { notice('نام و نام خانوادگی را وارد کن.'); return; }
                    const user = {...data.user!, name, bio, username, email, mobile, contact: email || mobile || data.user!.contact};
                    if (sessionStorage.getItem('gashta-session-only')) sessionStorage.setItem('gashta-user', JSON.stringify(user));
                    update(d => ({...d, user}));
                    setAccountEditing(false);
                    notice('اطلاعات حساب ذخیره شد.');
                  }}>
                    <div className={s.accountFields}>
                      <label className={s.accountField}>
                        <span><AtSign size={16}/> آیدی</span>
                        <input name="username" defaultValue={data.user.username || ''} dir="ltr" readOnly={!accountEditing} placeholder="آیدی خودت را وارد کن"/>
                      </label>
                      <label className={`${s.accountField} ${s.bioField}`}>
                        <span>بیوگرافی</span>
                        <textarea name="bio" defaultValue={data.user.bio || ''} readOnly={!accountEditing} rows={3} placeholder="چند کلمه درباره خودت…"/>
                      </label>
                      <label className={s.accountField}>
                        <span><UserRound size={16}/> نام و نام خانوادگی</span>
                        <input required name="name" defaultValue={data.user.name} readOnly={!accountEditing}/>
                      </label>
                      <label className={s.accountField}>
                        <span><Mail size={16}/> ایمیل</span>
                        <input name="email" type="email" defaultValue={data.user.email || (data.user.contact.includes('@') ? data.user.contact : '')} readOnly={!accountEditing} dir="ltr" placeholder="name@example.com"/>
                      </label>
                      <label className={s.accountField}>
                        <span><Phone size={16}/> شماره موبایل</span>
                        <input name="mobile" defaultValue={data.user.mobile || (/^(?:\+98|0)9\d{9}$/.test(data.user.contact) ? data.user.contact : '')} readOnly={!accountEditing} dir="ltr" placeholder="09xxxxxxxxx"/>
                      </label>
                      <div className={s.accountField}>
                        <span><LockKeyhole size={16}/> رمز عبور</span>
                        <div className={s.passwordRow}>
                          <input aria-label="رمز عبور" value="••••••••••••" readOnly dir="ltr"/>
                          <Link href="/auth?mode=forgot" className={s.recoveryLink}>بازیابی رمز عبور</Link>
                        </div>
                        <small>رمز عبور برای حفظ امنیت قابل مشاهده نیست.</small>
                      </div>
                      <div className={s.accountField}>
                        <span><CalendarDays size={16}/> تاریخ عضویت</span>
                        <input value={formatJoinDate(data.user.joinedAt)} readOnly/>
                      </div>
                    </div>
                    {accountEditing && (
                      <div className={s.accountFormActions}>
                        <button className={s.saveAccountButton}><Save size={16}/> ذخیره تغییرات</button>
                        <button type="button" className={s.cancelAccountButton} onClick={() => setAccountEditing(false)}><X size={16}/> انصراف</button>
                      </div>
                    )}
                  </form>
                </>
              ) : <Empty>برای مشاهده و ویرایش اطلاعات حساب ابتدا وارد شو.</Empty>}
            </section>
          )}

          {tab === 'saved' && (
            <div className={s.contentSections}>
              <ProfileRow title="سفرنامه‌های ذخیره‌شده" icon={<NotebookPen size={19}/>} count={savedStories.length}>
                {scrollRow(savedStories, story => <StoryCard story={story as Story}/>, 'هنوز سفرنامه‌ای ذخیره نکرده‌ای.')}
              </ProfileRow>
              <ProfileRow title="پلن‌کارت‌های ذخیره‌شده" icon={<CalendarDays size={19}/>} count={savedPlans.length}>
                {scrollRow(savedPlans, plan => <PlanCard plan={plan as Plan}/>, 'هنوز پلن‌کارتی ذخیره نکرده‌ای.')}
              </ProfileRow>
              <ProfileRow title="مکان‌های ذخیره‌شده" icon={<MapPin size={19}/>} count={savedPlaces.length}>
                {scrollRow(savedPlaces, place => <PlaceCard place={place as typeof places[number]}/>, 'هنوز مکانی ذخیره نکرده‌ای.')}
              </ProfileRow>
            </div>
          )}

          {tab === 'plans' && (
            <section className={s.contentSection}>
              <div className={s.sectionHeader}><div><h2>پلن‌کارت‌های من</h2><p>سفرهای در حال اجرا و برنامه‌هایی که به پایان رسانده‌ای.</p></div><Link className={s.writeButton} href="/builder"><Plus size={18}/> ساخت پلن</Link></div>
              <div className={s.innerTabs} role="tablist" aria-label="وضعیت پلن‌کارت‌ها">
                <button role="tab" aria-selected={planTab === 'active'} className={planTab === 'active' ? s.innerSelected : ''} onClick={() => setPlanTab('active')}><PlayCircle size={17}/> در حال اجرا</button>
                <button role="tab" aria-selected={planTab === 'finished'} className={planTab === 'finished' ? s.innerSelected : ''} onClick={() => setPlanTab('finished')}><CheckCircle2 size={17}/> پایان‌یافته</button>
              </div>
              {planTab === 'active' ? (
                activePlan.length ? <div className={s.planGrid}>{activePlan.map(plan => <PlanCard key={plan.id} plan={plan}/>)}</div> :
                  <Empty>در حال حاضر سفری در حال اجرا نداری. <Action href="/plans">دیدن پلن‌کارت‌ها</Action></Empty>
              ) : (
                finishedPlans.length ? <div className={s.planGrid}>{finishedPlans.map(plan => <PlanCard key={plan.id} plan={plan}/>)}</div> :
                  <Empty>هنوز پلن‌کارتی را به پایان نرسانده‌ای.</Empty>
              )}
              {planTab === 'finished' && data.history.filter(t => t.finished).length > 0 && (
                <div className={s.finishedLinks}>
                  <h3>جزئیات سفرهای پایان‌یافته</h3>
                  {data.history.filter(t => t.finished).map(trip => <Link key={trip.id} href={'/panel/runs/' + encodeURIComponent(trip.id)}><span>{trip.plan.title}<small>{trip.plan.city}</small></span><ArrowLeft size={17}/></Link>)}
                </div>
              )}
            </section>
          )}

          {tab === 'stories' && (
            <div className={s.contentSections}>
              <ProfileRow title="سفرنامه‌های منتشرشده" icon={<CheckCircle2 size={19}/>} count={authoredStories.length} action={<Link className={s.writeButton} href="/travelogues/new"><NotebookPen size={17}/> نوشتن سفرنامه</Link>}>
                {scrollRow(authoredStories, story => <StoryCard story={story as Story}/>, 'هنوز سفرنامه‌ای منتشر نکرده‌ای. اولین روایتت را بنویس.')}
              </ProfileRow>
              <ProfileRow title="پیش‌نویس‌ها" icon={<Pencil size={19}/>} count={drafts.length}>
                {drafts.length ? <div className={s.horizontalRow}>{drafts.map(story => <article className={s.draftCard} key={story.id}>
                  <img src={`/images/${story.image || 'hero'}.webp`} alt="" />
                  <div><span className={s.draftLabel}>پیش‌نویس</span><h3>{story.title || 'پیش‌نویس بدون عنوان'}</h3><p>{story.city || 'مقصد ثبت نشده'}</p>
                    <div className={s.draftActions}><Link href={'/travelogues/edit?id=' + encodeURIComponent(story.id)}><Pencil size={15}/> ادامه نوشتن</Link><button onClick={() => { if (window.confirm('این پیش‌نویس حذف شود؟')) update(d => ({...d, drafts: d.drafts.filter(x => x.id !== story.id)})); }}>حذف</button></div>
                  </div>
                </article>)}</div> : <div className={s.rowEmpty}>پیش‌نویسی نداری؛ می‌توانی سفرنامه‌ات را بنویسی و بعداً منتشر کنی.</div>}
              </ProfileRow>
            </div>
          )}
        </>
      )}
    </main>
  );
}

function formatJoinDate(value?: string) {
  if (!value) return 'ثبت نشده';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('fa-IR', {year:'numeric', month:'long', day:'numeric'});
}

function ProfileRow({title,icon,count,action,children}:{title:string;icon:ReactNode;count:number;action?:ReactNode;children:ReactNode}) {
  return <section className={s.contentSection}><div className={s.sectionHeader}><div className={s.rowTitle}>{icon}<div><h2>{title}</h2><span>{fa(count)} مورد</span></div></div>{action}</div>{children}</section>;
}
