'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { fa, places, plans, stories, type Activity, type Plan } from '@/lib/data';
import { put, toggle, uid, useStore, type Trip } from '@/lib/state';
import { Action, Empty, Heading, Icon, Options, Picture, PlaceCard, PlanCard, StoryCard } from '@/components/ui';

import {budgets,types,destinations,interests,date,count,percent,move,valid} from './helpers';
import {ActivityEditor} from './ActivityEditor';
export function History() {
  const {data}=useStore();const [filter,F]=useState('همه');
  const list=[...(data.active?[data.active]:[]),...data.history].filter(t=>filter==='همه'||(filter==='در حال اجرا'?!t.finished:!!t.finished));
  return <div className="wrap page"><Heading eyebrow="سفرهای من" title="سوابق اجرا" description="پیشرفت، مسیر و تاریخ سفرهای قبلی و فعلی."/><div className="chips">{['همه','پایان یافته','در حال اجرا'].map(x=><button type="button" key={x} className={filter===x?'chip on':'chip'} aria-pressed={filter===x} onClick={()=>F(x)}>{x}</button>)}</div><div className="stack">{list.length?list.map(t=><details key={t.id} className="panel history-item"><summary><Picture image={t.plan.image}/><div><h3>{t.plan.title}</h3><p>{fa((t.expenses||[]).reduce((sum,e)=>sum+e.amount,0))} تومان مخارج ثبت‌شده</p><p>{date(t.started)}{t.finished?' تا '+date(t.finished):''}</p></div><span className="chip">{t.finished?'پایان یافته':'در حال اجرا'} · {fa(percent(t))}٪</span></summary><ul>{t.plan.activities.map(a=><li key={a.id}>روز {fa(a.day)} · {a.title} · {t.done.includes(a.id)?'انجام شد':'انجام نشده'}</li>)}</ul><Action href={t.finished?'/travelogues/new?trip='+t.id:'/active-trip'} secondary>{t.finished?'نوشتن سفرنامه':'ادامه سفر'}</Action></details>):<Empty>سفری در این بخش ثبت نشده است.</Empty>}</div></div>;
}
