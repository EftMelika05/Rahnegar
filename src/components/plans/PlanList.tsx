'use client';
import Link from 'next/link';
import { useState } from 'react';
import { fa, places, plans, stories, type Story, type Plan } from '@/lib/data';
import { Action, Comments, Empty, Heading, Icon, Like, Options, Picture, PlaceCard, PlanCard, Save, Section, StoryCard } from '@/components/ui';
import { publicPlans } from '@/lib/planner';
import { useStore } from '@/lib/state';
const categories=['همه','طبیعت','روستا','تاریخی'];
const match=(value:string,q:string)=>value.replace(/[يى]/g,'ی').replace(/ك/g,'ک').includes(q.trim().replace(/[يى]/g,'ی').replace(/ك/g,'ک'));
export function PlanList() {
  const [q,Q]=useState(''),[days,D]=useState('همه'),[budget,B]=useState('همه'),[type,T]=useState('همه');
  const {data}=useStore();const list=[...publicPlans(data.published),...plans].filter(p=>match(p.title+' '+p.city,q)&&(days==='همه'||fa(p.days)===days)&&(budget==='همه'||p.budget===budget)&&(type==='همه'||p.type===type));
  return <div className="wrap page"><Heading eyebrow="برنامه‌های آماده" title="پلن‌کارت‌های سفر" description="برنامهٔ روزبه‌روز را ببین و سفر را با مسیر دلخواهت شروع کن."><Action href="/builder"><Icon name="plus"/> ساخت پلن شخصی</Action></Heading>
    <div className="filter"><label className="search"><Icon name="search"/><input aria-label="جست‌وجوی پلن" placeholder="عنوان یا مقصد…" value={q} onChange={e=>Q(e.target.value)}/></label>
    <label>تعداد روز<select value={days} onChange={e=>D(e.target.value)}><Options values={['همه',...Array.from({length:14},(_,i)=>fa(i+1))]}/></select></label><label>سطح مالی<select value={budget} onChange={e=>B(e.target.value)}><Options values={['همه','اقتصادی','معمولی','لوکس']}/></select></label><label>نوع سفر<select value={type} onChange={e=>T(e.target.value)}><Options values={['همه','خانوادگی','دوستانه','دونفره']}/></select></label></div>
    <p className="muted">{fa(list.length)} برنامه</p>{list.length?<div className="grid">{list.map(p=><PlanCard key={p.id} plan={p}/>)}</div>:<Empty>برنامه‌ای با این فیلترها پیدا نشد.</Empty>}</div>;
}
