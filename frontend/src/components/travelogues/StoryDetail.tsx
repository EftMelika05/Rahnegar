'use client';
import Link from 'next/link';
import { useState } from 'react';
import { fa, places, plans, stories, type Story, type Plan } from '@/lib/data';
import { Action, Comments, Empty, Heading, Icon, Like, Options, Picture, PlaceCard, PlanCard, Save, Section, StoryCard } from '@/components/ui';
import { useStore,toggle } from '@/lib/state';
const categories=['همه','طبیعت','روستا','تاریخی'];
const match=(value:string,q:string)=>value.replace(/[يى]/g,'ی').replace(/ك/g,'ک').includes(q.trim().replace(/[يى]/g,'ی').replace(/ك/g,'ک'));
export function StoryDetail({story:s}:{story:Story}) {
  const {data,update}=useStore();const place=places.find(p=>p.id===s.place);
  return <div className="wrap page"><Link className="back" href="/explore">بازگشت به اکسپلور</Link><Heading eyebrow={'سفرنامه · '+s.city} title={s.title} description={s.author}><div className="row"><Save id={'story:'+s.id}/><Like story={s}/></div></Heading><Picture image={s.image} className="cover"/><div className="story-byline"><span className="step-icon">{s.author.slice(0,1)}</span><div><strong>{s.author}</strong><p>روایت سفر · {s.city}</p><Link href={'/people/'+encodeURIComponent(s.author)}>مشاهده پروفایل</Link></div><button className="chip" onClick={()=>update(d=>({...d,following:toggle(d.following,s.author)}))}>{data.following.includes(s.author)?'دنبال می‌کنید':'دنبال کردن'}</button><span className="chip">{fa(Math.max(1,Math.ceil(s.body.length/650)))} دقیقه مطالعه</span></div><article className="prose">{s.body.split('\n').filter(Boolean).map((p,i)=><p key={i}>{p}</p>)}{place&&<Action secondary href={'/places/'+place.id}><Icon name="pin"/>{place.title}</Action>}{data.published.some(p=>p.id===s.id)&&<Action secondary href={'/travelogues/edit?id='+s.id}>ویرایش سفرنامه</Action>}</article>{s.journal&&<section className="panel stack"><h2>خاطرات روزبه‌روز</h2>{s.journal.map((j,i)=><div className="journey-item" key={i}><small>روز {fa(j.day)}</small><h3>{j.title}</h3><p>{j.text}</p>{j.photo&&<img className="memory-photo" src={j.photo} alt={j.title}/>}</div>)}</section>}{s.plan&&<Action href={'/builder?plan=shared-'+s.id}>استفاده از برنامه این سفر</Action>}<Comments id={'story:'+s.id}/></div>;
}
