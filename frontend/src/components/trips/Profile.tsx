'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { fa, places, plans, stories, type Activity, type Plan } from '@/lib/data';
import { put, toggle, uid, useStore, type Trip } from '@/lib/state';
import { Action, Empty, Heading, Icon, Options, Picture, PlaceCard, PlanCard, StoryCard } from '@/components/ui';

import {budgets,types,destinations,interests,date,count,percent,move,valid} from './helpers';
import {ActivityEditor} from './ActivityEditor';
import {publicPlans} from '@/lib/planner';
const tabs=['ذخیره‌ها','پلن‌های شخصی','سفرنامه‌ها','پیش‌نویس‌ها','اطلاعات حساب'];
export function Profile() {
  const {data,update,notice}=useStore(),[tab,T]=useState(tabs[0]);
  const savedPlaces=places.filter(p=>data.saved.includes('place:'+p.id)),savedPlans=[...plans,...publicPlans(data.published)].filter(p=>data.saved.includes('plan:'+p.id)),savedStories=[...data.published,...stories].filter(s=>data.saved.includes('story:'+s.id));
  return <div className="wrap page"><Heading eyebrow="حساب کاربری" title={data.user?.name||'پروفایل مسافر'} description={data.user?.bio||'برنامه‌ها، مقصدهای ذخیره‌شده و نوشته‌های سفر.'}>{!data.user&&<Action href="/auth">ورود / ثبت‌نام</Action>}</Heading><div className="row profile-actions"><Action href="/active-trip" secondary>سفر در حال اجرا</Action><Action href="/history" secondary>سوابق اجرا</Action><Action href="/travelogues/new" secondary>نوشتن سفرنامه</Action></div><div className="chips">{tabs.map(x=><button key={x} className={tab===x?'chip on':'chip'} aria-pressed={tab===x} onClick={()=>T(x)}>{x}</button>)}</div>
    {tab===tabs[0]&&((savedPlaces.length+savedPlans.length+savedStories.length)?<div className="grid">{savedPlaces.map(p=><PlaceCard key={p.id} place={p}/>)}{savedPlans.map(p=><PlanCard key={p.id} plan={p}/>)}{savedStories.map(s=><StoryCard key={s.id} story={s}/>)}</div>:<Empty>با دکمهٔ نشانک، مکان‌ها و برنامه‌ها را اینجا نگه دار.</Empty>)}
    {tab===tabs[1]&&(data.custom.length?<div className="stack">{data.custom.map(p=><div className="panel inline-card" key={p.id}><div><h3>{p.title}</h3><p>{p.city} · {fa(p.days)} روز</p></div><Action href={'/builder?plan='+p.id} secondary>ویرایش و شروع</Action></div>)}</div>:<Empty><p>پلن شخصی ذخیره نشده است.</p><Action href="/builder">ساخت پلن</Action></Empty>)}
    {tab===tabs[2]&&(data.published.length?<div className="grid">{data.published.map(s=><StoryCard key={s.id} story={s}/>)}</div>:<Empty>سفرنامه‌ای منتشر نشده است.</Empty>)}
    {tab===tabs[3]&&(data.drafts.length?<div className="stack">{data.drafts.map(s=><div className="panel inline-card" key={s.id}><h3>{s.title||'پیش‌نویس بدون عنوان'}</h3><div className="row"><Action href={'/travelogues/edit?id='+s.id} secondary>ادامه ویرایش</Action><button className="button secondary" onClick={()=>{if(window.confirm('این پیش‌نویس حذف شود؟'))update(d=>({...d,drafts:d.drafts.filter(x=>x.id!==s.id)}));}}>حذف</button></div></div>)}</div>:<Empty>پیش‌نویسی وجود ندارد.</Empty>)}
    {tab===tabs[4]&&(data.user?<form className="panel narrow stack" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget),name=String(f.get('name')).trim(),bio=String(f.get('bio')).trim();if(!name)return;const user={...data.user!,name,bio,username:String(f.get('username')||'').trim()};if(sessionStorage.getItem('gashta-session-only'))sessionStorage.setItem('gashta-user',JSON.stringify(user));update(d=>({...d,user}));notice('اطلاعات حساب ذخیره شد.');}}><label>نام<input required name="name" defaultValue={data.user.name}/></label><label>ایمیل یا شماره موبایل<input readOnly value={data.user.contact} dir="ltr"/></label><label>نام کاربری<input name="username" defaultValue={data.user.username||''}/></label><label>درباره من<textarea name="bio" defaultValue={data.user.bio}/></label><div className="row"><button className="button">ذخیره اطلاعات</button><button type="button" className="button secondary" onClick={()=>{sessionStorage.removeItem('gashta-user');sessionStorage.removeItem('gashta-session-only');update(d=>({...d,user:null}));}}>خروج</button></div></form>:<Empty>برای ثبت اطلاعات حساب وارد شو.</Empty>)}</div>;
}
