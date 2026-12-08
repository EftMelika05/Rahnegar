'use client';
import Link from 'next/link';
import st from './StoryDetail.module.css';
import {formatDate} from '@/lib/jalali';
import { useState } from 'react';
import { fa, places, plans, stories, type Story, type Plan } from '@/lib/data';
import { Action, Comments, Empty, Heading, Icon, Like, Options, Picture, PlaceCard, PlanCard, Save, Section, StoryCard } from '@/components/ui';
import { useStore } from '@/lib/state';
const categories=['همه','طبیعت','روستا','تاریخی'];
const match=(value:string,q:string)=>value.replace(/[يى]/g,'ی').replace(/ك/g,'ک').includes(q.trim().replace(/[يى]/g,'ی').replace(/ك/g,'ک'));
export function StoryDetail({story:s}:{story:Story}) {
  const {data}=useStore();const place=places.find(p=>p.id===s.place);const generatedBody=s.journal?.map(j=>`روز ${fa(j.day)} · ${j.title}\n${j.text}`).join('\n\n');
  return <div className={`wrap page ${st.root}`}><Link className="back" href="/explore">بازگشت به اکسپلور</Link><Heading eyebrow={'سفرنامه · '+s.city} title={s.title} description={s.author}><div className="row"><Save id={'story:'+s.id}/><Like story={s}/></div></Heading><div className={st.cover}>{s.image?.startsWith('data:')?<img src={s.image} alt={s.title}/>:<Picture image={s.image} alt={s.title}/>}</div><div className="story-byline"><span className="step-icon">{s.author.slice(0,1)}</span><div><strong>{s.author}</strong><p>روایت سفر · {s.city}</p><p>تاریخ انتشار: {formatDate(s.publishedAt||s.createdAt)}</p><Link href={'/people/'+encodeURIComponent(s.author)}>مشاهده پروفایل</Link></div><span className="chip">{fa(Math.max(1,Math.ceil(s.body.length/650)))} دقیقه مطالعه</span></div><article className={`prose ${st.article}`}>{(!s.journal?.length||s.body.trim()!==generatedBody?.trim())&&s.body.split('\n').filter(Boolean).map((p,i)=><p key={i}>{p}</p>)}{place&&<Action secondary href={'/places/'+place.id}><Icon name="pin"/>{place.title}</Action>}{data.published.some(p=>p.id===s.id)&&<Action secondary href={'/travelogues/edit?id='+s.id}>ویرایش سفرنامه</Action>}</article>{!!s.photos?.length&&<section className={st.storyGallery} aria-label="تصاویر سفرنامه">{s.photos.map((photo,i)=>photo.startsWith('data:')?<img key={i} src={photo} alt={'تصویر سفر '+fa(i+1)}/>:<Picture key={i} image={photo} alt={'تصویر سفر '+fa(i+1)}/>)}</section>}{s.journal&&<section className={`panel stack ${st.journal}`}><h2>خاطرات روزبه‌روز</h2>{s.journal.map((j,i)=><div className="journey-item" key={i}><small>روز {fa(j.day)}</small><h3>{j.title}</h3><p>{j.text}</p>{j.photo&&<img className="memory-photo" src={j.photo} alt={j.title}/>}</div>)}</section>}{s.plan&&s.status!=='draft'&&<Action href={'/builder?plan=shared-'+encodeURIComponent(s.id)}>استفاده از برنامه این سفر</Action>}<Comments id={'story:'+s.id}/></div>;
}
