'use client';
import Link from 'next/link';
import { useState } from 'react';
import { fa, places, plans, stories, type Story, type Plan } from '@/lib/data';
import { Action, Comments, Empty, Heading, Icon, Like, Options, Picture, PlaceCard, PlanCard, Save, Section, StoryCard } from '@/components/ui';
import { useStore } from '@/lib/state';
const categories=['همه','طبیعت','روستا','تاریخی'];
const match=(value:string,q:string)=>value.replace(/[يى]/g,'ی').replace(/ك/g,'ک').includes(q.trim().replace(/[يى]/g,'ی').replace(/ك/g,'ک'));
export function PlanDetail({plan:p}:{plan:Plan}) {
  return <div className="wrap page"><Link className="back" href="/plans">بازگشت به پلن‌کارت‌ها</Link><Heading eyebrow={p.city+' · '+fa(p.days)+' روز'} title={p.title} description={p.description}><Save id={'plan:'+p.id}/></Heading><Picture className="cover" image={p.image}/>
  <div className="split"><section className="panel"><h2>مسیر روزبه‌روز</h2>{Array.from({length:p.days},(_,i)=><div key={i}><h3>روز {fa(i+1)} · {p.themes?.[i]||'ترکیبی'}</h3><ol className="timeline">{p.activities.filter(a=>a.day===i+1).map(a=><li key={a.id}><span className="muted" dir="ltr">{a.time}{a.endTime?' – '+a.endTime:''}</span>{a.place&&<Picture className="activity-thumb" image={places.find(x=>x.id===a.place)?.image||p.image}/>}<strong>{a.place?<Link href={'/places/'+a.place}>{a.title}</Link>:a.title}</strong><small>{a.duration}</small></li>)}</ol></div>)}</section><aside className="panel sticky"><h2>خلاصه برنامه</h2><div className="detail-facts"><div><small>مقصد</small><strong>{p.city}</strong></div><div><small>مدت سفر</small><strong>{fa(p.days)} روز</strong></div><div><small>نوع سفر</small><strong>{p.type}</strong></div><div><small>سطح مالی</small><strong>{p.budget}</strong></div></div><p>{fa(p.activities.length)} فعالیت برنامه‌ریزی شده</p>{p.author&&<p>برنامه اشتراکی از {p.author}</p>}<Action href={'/builder?plan='+p.id}>ویرایش و شروع سفر <Icon name="arrow"/></Action></aside></div></div>;
}
