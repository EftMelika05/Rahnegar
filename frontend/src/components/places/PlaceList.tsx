'use client';
import Link from 'next/link';
import { useState } from 'react';
import { fa, places, plans, stories, type Story, type Plan } from '@/lib/data';
import { Action, Comments, Empty, Heading, Icon, Like, Options, Picture, PlaceCard, PlanCard, Save, Section, StoryCard } from '@/components/ui';
import { useStore } from '@/lib/state';
const categories=['همه',...new Set(places.map(p=>p.kind))];
const match=(value:string,q:string)=>value.replace(/[يى]/g,'ی').replace(/ك/g,'ک').includes(q.trim().replace(/[يى]/g,'ی').replace(/ك/g,'ک'));
export function PlaceList() {
  const [q,query]=useState(''),[kind,setKind]=useState('همه'),[region,setRegion]=useState('همه استان‌ها'),[sort,setSort]=useState(false),[level,L]=useState('همه');
  const list=places.filter(p=>(level==='همه'||p.financialLevel===level)&&(kind==='همه'||p.kind===kind)&&(region==='همه استان‌ها'||p.region===region)&&match(p.title+' '+p.city+' '+p.region,q));
  if(sort) list.sort((a,b)=>b.rating-a.rating);
  return <div className="wrap page"><Heading eyebrow="مقصدهای ایران" title="کشف مکان‌ها" description="از کوهپایه‌های گیلان تا باغ‌های شیراز، مقصد بعدی‌ات را پیدا کن."/>
    <div className="filter"><label className="search"><Icon name="search"/><input aria-label="جست‌وجوی مکان" placeholder="نام مکان یا شهر…" value={q} onChange={e=>query(e.target.value)}/></label><select aria-label="فیلتر استان" value={region} onChange={e=>setRegion(e.target.value)}><Options values={['همه استان‌ها',...new Set(places.map(p=>p.region))]}/></select><select aria-label="سطح مالی" value={level} onChange={e=>L(e.target.value)}><Options values={['همه','اقتصادی','معمولی','لوکس']}/></select><button className="button secondary" aria-pressed={sort} onClick={()=>setSort(!sort)}>{sort?'ترتیب پیش‌فرض':'بالاترین امتیاز'}</button></div>
    <div className="chips">{categories.map(c=><button key={c} className={kind===c?'chip on':'chip'} aria-pressed={kind===c} onClick={()=>setKind(c)}>{c}</button>)}</div>
    <p className="muted">{fa(list.length)} مکان</p>{list.length?<div className="grid">{list.map(p=><PlaceCard key={p.id} place={p}/>)}</div>:<Empty>مکانی با این فیلترها پیدا نشد.</Empty>}</div>;
}
