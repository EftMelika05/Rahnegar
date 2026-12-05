'use client';
import Link from 'next/link';
import { useState } from 'react';
import { fa, places, plans, stories, type Story, type Plan } from '@/lib/data';
import { Action, Comments, Empty, Heading, Icon, Like, Options, Picture, PlaceCard, PlanCard, Save, Section, StoryCard } from '@/components/ui';
import { useStore } from '@/lib/state';
const categories=['همه','طبیعت','روستا','تاریخی'];
const match=(value:string,q:string)=>value.replace(/[يى]/g,'ی').replace(/ك/g,'ک').includes(q.trim().replace(/[يى]/g,'ی').replace(/ك/g,'ک'));
export function Explore() {
  const {data}=useStore();const [q,Q]=useState(''),[sort,S]=useState<'latest'|'popular'>('latest');
  const list=[...data.published,...stories].filter(s=>match(s.title+' '+s.city+' '+s.author,q));
  list.sort((a,b)=>sort==='latest'
    ?new Date(b.publishedAt||b.createdAt||0).getTime()-new Date(a.publishedAt||a.createdAt||0).getTime()
    :b.likes+Number(data.liked.includes(b.id))-a.likes-Number(data.liked.includes(a.id)));
  return <div className="wrap page"><Heading eyebrow="از زبان مسافران" title="اکسپلور" description="مسیرها و خاطره‌هایی که مسافران از ایران نوشته‌اند."><Action href="/travelogues/new"><Icon name="plus"/> نوشتن سفرنامه</Action></Heading><div className="filter"><label className="search"><Icon name="search"/><input aria-label="جست‌وجوی سفرنامه" placeholder="سفرنامه، شهر یا نویسنده…" value={q} onChange={e=>Q(e.target.value)}/></label><button className="button secondary" aria-pressed={sort==='latest'} onClick={()=>S('latest')}>جدیدترین‌ها</button><button className="button secondary" aria-pressed={sort==='popular'} onClick={()=>S('popular')}>محبوب‌ترین‌ها</button></div>{list.length?<div className="grid">{list.map(s=><StoryCard key={s.id} story={s}/>)}</div>:<Empty>سفرنامه‌ای پیدا نشد.</Empty>}</div>;
}
