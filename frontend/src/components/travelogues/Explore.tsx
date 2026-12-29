'use client';
import Link from 'next/link';
import s from './Explore.module.css';
import { useState } from 'react';
import {formatDate} from '@/lib/jalali';
import {authorProfileHref} from '@/lib/utils';
import {MessageCircle,ArrowLeft,UserRound} from 'lucide-react';
import { fa, places, plans, stories, type Story, type Plan } from '@/lib/data';
import { Action, Comments, Empty, Heading, Icon, Like, Options, Picture, PlaceCard, PlanCard, Save, Section, StoryCard } from '@/components/ui';
import { useStore } from '@/lib/state';
const categories=['همه','طبیعت','روستا','تاریخی'];
const match=(value:string,q:string)=>value.replace(/[يى]/g,'ی').replace(/ك/g,'ک').includes(q.trim().replace(/[يى]/g,'ی').replace(/ك/g,'ک'));
export function Explore() {
  const {data}=useStore();const [q,Q]=useState(''),[sort,S]=useState<'latest'|'popular'>('latest');
  const list=[...data.published,...stories].filter((s,i,all)=>s.status!=='draft'&&all.findIndex(x=>x.id===s.id)===i&&match(s.title+' '+s.city+' '+s.author,q));
  list.sort((a,b)=>sort==='latest'
    ?new Date(b.publishedAt||b.createdAt||0).getTime()-new Date(a.publishedAt||a.createdAt||0).getTime()
    :b.likes+Number(data.liked.includes(b.id))-a.likes-Number(data.liked.includes(a.id)));
  return <div className={`wrap page ${s.root}`}><header className={s.hero}><div><span>از زبان مسافران · ره‌نگار</span><h1>هر مسیر، یک روایت</h1><p>ایران را از نگاه مسافرانی ببین که پیش از تو راه افتاده‌اند.</p><Action href="/profile?tab=stories">سفرنامه‌های من</Action></div><Picture image="masal" alt="چشم‌انداز گیلان"/></header><div className="filter"><label className="search"><Icon name="search"/><input aria-label="جست‌وجوی سفرنامه" placeholder="سفرنامه، شهر یا نویسنده…" value={q} onChange={e=>Q(e.target.value)}/></label><button className="button secondary" aria-pressed={sort==='latest'} onClick={()=>S('latest')}>جدیدترین‌ها</button><button className="button secondary" aria-pressed={sort==='popular'} onClick={()=>S('popular')}>محبوب‌ترین‌ها</button>{q&&<button className="button secondary" onClick={()=>Q('')}>پاک کردن جست‌وجو</button>}</div>{list.length>0&&<p className="muted">{fa(list.length)} سفرنامه</p>}{list.length?<div className={s.storyGrid}>{list.map(s=><StoryPost key={s.id} story={s}/>)}</div>:<Empty>سرویس دریافت سفرنامه‌ها هنوز به بک‌اند متصل نشده است.</Empty>}</div>;
}

function StoryPost({story}:{story:Story}){const photo=story.image?.startsWith('data:')?story.image:story.photos?.[0]||story.journal?.find(j=>j.photo)?.photo;const href='/travelogues/'+story.id;return <article className={s.post}><header className={s.postHeader}><Link href={authorProfileHref(story.author)} className={s.author}><span className={s.avatar}><UserRound size={21}/></span><span><strong>{story.author}</strong><small>{story.city}</small></span></Link><small>{formatDate(story.publishedAt||story.createdAt)}</small></header><Link className={s.postPhoto} href={href}>{photo?<img src={photo} alt={story.title}/>:<Picture image={story.image} alt={story.title}/>}</Link><div className={s.postBody}><div className={s.postActions}><Like story={story}/><Link href={href} aria-label="خواندن دیدگاه‌ها"><MessageCircle size={23}/></Link><span className={s.postSave}><Save id={'story:'+story.id}/></span></div><Link href={href}><h2>{story.title}</h2></Link><p>{story.summary||story.body||story.journal?.find(j=>j.text)?.text||'روایت سفر'}</p><Link className={s.readMore} href={href}>ادامه روایت <ArrowLeft size={17}/></Link></div></article>}
