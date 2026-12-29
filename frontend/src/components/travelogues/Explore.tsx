'use client';
import Link from 'next/link';
import s from './Explore.module.css';
import { useEffect, useState } from 'react';
import {formatDate} from '@/lib/jalali';
import {authorProfileHref} from '@/lib/utils';
import {MessageCircle,ArrowLeft,UserRound} from 'lucide-react';
import { fa, type Story, type Place } from '@/lib/data';
import { Action, Empty, Icon, Like, Picture, PlaceCard, Save } from '@/components/ui';
import { ApiStatus } from '@/components/ui/ApiStatus';
import { apiRequest } from '@/lib/api-client';
import { useStore } from '@/lib/state';
import { getCategories, getCities, getProvinces, mapApiPlace, type ApiPlace } from '@/lib/places-api';
import { listStories, type Pagination } from '@/lib/travelogues-api';
import { useApiResource } from '@/lib/use-api-resource';
const sorts={stories:[['latest','جدیدترین‌ها'],['popular','محبوب‌ترین‌ها']],places:[['rating','بالاترین امتیاز'],['reviews','بیشترین نظر'],['newest','تازه‌ترین'],['name','نام']]} as const;
type Tab=keyof typeof sorts;
export function Explore() {
  const [tab,setTab]=useState<Tab>('stories'),[q,setQ]=useState(''),[search,setSearch]=useState(''),[sort,setSort]=useState<string>('latest');
  const [province,setProvince]=useState(''),[city,setCity]=useState(''),[category,setCategory]=useState(''),[page,setPage]=useState(1);
  useEffect(()=>{const id=setTimeout(()=>{setSearch(q.trim());setPage(1);},350);return ()=>clearTimeout(id);},[q]);
  const provinces=useApiResource('explore-provinces',getProvinces);
  const cities=useApiResource(`explore-cities:${province}`,signal=>getCities(province?Number(province):undefined,signal));
  const categories=useApiResource('explore-categories',getCategories);
  const params={search,province_id:province,city_id:city,category_id:category,sort_by:sort,page,page_size:12};
  const {data:store}=useStore();
  const result=useApiResource(`explore:${store.user?.id||''}:${tab}:${JSON.stringify(params)}`,async signal=>{
    if(tab==='stories'){const r=await listStories(params,signal);return {stories:r.travelogues,places:[] as Place[],total:r.pagination.total_count,pages:r.pagination.total_pages};}
    const r=await apiRequest<{places:ApiPlace[];pagination:Pagination}>('places',{params,signal});
    return {stories:[] as Story[],places:r.places.map(mapApiPlace),total:r.pagination.total_count,pages:r.pagination.total_pages};
  });
  const change=(set:(v:string)=>void)=>(e:{target:{value:string}})=>{set(e.target.value);setPage(1);};
  const openTab=(next:Tab)=>{setTab(next);setSort(sorts[next][0][0]);setPage(1);};
  const data=result.data;
  return <div className={`wrap page ${s.root}`}><header className={s.hero}><div><span>از زبان مسافران · ره‌نگار</span><h1>هر مسیر، یک روایت</h1><p>ایران را از نگاه مسافرانی ببین که پیش از تو راه افتاده‌اند.</p><Action href="/profile?tab=stories">سفرنامه‌های من</Action></div><Picture image="masal" alt="چشم‌انداز گیلان"/></header>
  <div className="filter"><button className={'button'+(tab==='stories'?'':' secondary')} aria-pressed={tab==='stories'} onClick={()=>openTab('stories')}>سفرنامه‌ها</button><button className={'button'+(tab==='places'?'':' secondary')} aria-pressed={tab==='places'} onClick={()=>openTab('places')}>مکان‌ها</button><label className="search"><Icon name="search"/><input aria-label="جست‌وجو" placeholder={tab==='stories'?'سفرنامه، شهر یا نویسنده…':'نام مکان یا شهر…'} value={q} onChange={e=>setQ(e.target.value)}/></label></div>
  <div className="filter"><select aria-label="استان" value={province} onChange={e=>{change(setProvince)(e);setCity('');}}><option value="">همه استان‌ها</option>{provinces.data?.map(p=><option key={p.province_id} value={p.province_id}>{p.name}</option>)}</select><select aria-label="شهر" value={city} onChange={change(setCity)}><option value="">همه شهرها</option>{cities.data?.map(c=><option key={c.city_id} value={c.city_id}>{c.name}</option>)}</select><select aria-label="دسته‌بندی" value={category} onChange={change(setCategory)}><option value="">همه دسته‌ها</option>{categories.data?.map(c=><option key={c.category_id} value={c.category_id}>{c.name}</option>)}</select><select aria-label="مرتب‌سازی" value={sort} onChange={change(setSort)}>{sorts[tab].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></div>
  <ApiStatus loading={result.loading} error={result.error} retry={result.retry}/>
  {data&&data.total>0&&<p className="muted">{fa(data.total)} {tab==='stories'?'سفرنامه':'مکان'}</p>}
  {data&&data.stories.length>0&&<div className={s.storyGrid}>{data.stories.map(x=><StoryPost key={x.id} story={x}/>)}</div>}
  {data&&data.places.length>0&&<div className="grid">{data.places.map(x=><PlaceCard key={x.id} place={x}/>)}</div>}
  {data&&data.total===0&&<Empty>نتیجه‌ای پیدا نشد.</Empty>}
  {data&&data.pages>1&&<div className="filter"><button className="button secondary" disabled={page<=1} onClick={()=>setPage(page-1)}>قبلی</button><span>{fa(page)} از {fa(data.pages)}</span><button className="button secondary" disabled={page>=data.pages} onClick={()=>setPage(page+1)}>بعدی</button></div>}
  </div>;
}

function StoryPost({story}:{story:Story}){const photo=/^(data:|https?:)/.test(story.image)?story.image:story.photos?.[0]||story.journal?.find(j=>j.photo)?.photo;const href='/travelogues/'+story.id;return <article className={s.post}><header className={s.postHeader}><Link href={authorProfileHref(story.authorUsername||story.author)} className={s.author}><span className={s.avatar}><UserRound size={21}/></span><span><strong>{story.author}</strong><small>{story.city}</small></span></Link><small>{formatDate(story.publishedAt||story.createdAt)}</small></header><Link className={s.postPhoto} href={href}>{photo?<img src={photo} alt={story.title}/>:<Picture image={story.image} alt={story.title}/>}</Link><div className={s.postBody}><div className={s.postActions}><Like story={story}/><Link href={href} aria-label="خواندن دیدگاه‌ها"><MessageCircle size={23}/></Link><span className={s.postSave}><Save id={'story:'+story.id}/></span></div><Link href={href}><h2>{story.title}</h2></Link><p>{story.summary||story.body||story.journal?.find(j=>j.text)?.text||'روایت سفر'}</p><Link className={s.readMore} href={href}>ادامه روایت <ArrowLeft size={17}/></Link></div></article>}
