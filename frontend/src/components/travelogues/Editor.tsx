'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { places, type Story } from '@/lib/data';
import { put, uid, useStore, type User } from '@/lib/state';
import { Action, Empty, Heading, Icon, Options, Picture } from '@/components/ui';

export function Editor() {
  const params=useSearchParams(),{data,ready}=useStore();
  const id=params.get('id'), trip=data.history.find(t=>t.id===params.get('trip'));
  const previous=[...data.drafts,...data.published].find(s=>s.id===id||(!id&&trip&&s.trip===trip.id));
  if(!ready)return <div className="wrap page"><Empty>در حال بارگذاری…</Empty></div>;
  if(!previous&&!trip)return <div className="wrap page"><Empty>سفرنامه باید به یک سفر ثبت‌شده تعلق داشته باشد. <Action href="/history">سوابق سفر</Action></Empty></div>;
  if(id&&!previous)return <div className="wrap page"><Empty>این نوشته پیدا نشد.</Empty></div>;
  return <StoryForm key={id||trip?.id||'new'} previous={previous} trip={trip?.id} tripCity={trip?.plan.city} tripTitle={trip?.plan.title}/>;
}
function StoryForm({previous,trip,tripCity,tripTitle}:{previous?:Story;trip?:string;tripCity?:string;tripTitle?:string}) {
  const router=useRouter(),{data,update,notice}=useStore();
  const [id,I]=useState(previous?.id), [title,T]=useState(previous?.title||tripTitle||''), [city,C]=useState(previous?.city||tripCity||''), [body,B]=useState(previous?.body||''), [image,P]=useState(previous?.image||'masal'), [place,S]=useState(previous?.place||''), [preview,V]=useState(false);
  function save(publish:boolean){
    if(publish&&(!title.trim()||!city.trim()||!body.trim())){notice('عنوان، شهر و متن را کامل کن.');return;}
    const story={...previous,id:id||uid(),title:title.trim(),city:city.trim(),author:previous?.author||data.user?.name||'مسافر ره‌نگار',body:body.trim(),image,likes:previous?.likes||0,place:place||undefined,trip:previous?.trip||trip,summary:body.trim().slice(0,200),status:publish?'published' as const:'draft' as const,createdAt:previous?.createdAt||new Date().toISOString(),publishedAt:publish?(previous?.publishedAt||new Date().toISOString()):undefined,plan:previous?.plan||data.history.find(t=>t.id===trip)?.plan};
    I(story.id);
    update(d=>publish?{...d,published:put(d.published,story),drafts:d.drafts.filter(x=>x.id!==story.id)}:{...d,drafts:put(d.drafts,story)});
    notice(publish?'سفرنامه منتشر شد.':'پیش‌نویس ذخیره شد.');
    if(publish)router.push('/travelogues/'+story.id);
  }
  return <div className="wrap page"><Heading eyebrow="دفتر سفر" title={previous?'ویرایش سفرنامه':'نوشتن سفرنامه'} description="عنوان، تصویر و خاطره‌های مسیر را ثبت کن."/><div className="split builder"><form className="panel stack" onSubmit={e=>{e.preventDefault();save(true);}}>
    <label>عنوان سفرنامه<input value={title} onChange={e=>T(e.target.value)} maxLength={100} required/></label><label>شهر یا منطقه<input value={city} onChange={e=>C(e.target.value)} maxLength={50} required/></label><label>مکان مرتبط<select value={place} onChange={e=>S(e.target.value)}><option value="">بدون مکان</option>{places.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label><label>تصویر جلد<select value={image} onChange={e=>P(e.target.value)}>{places.map(p=><option key={p.id} value={p.image}>{p.title}</option>)}</select></label>
    <label>متن سفرنامه<textarea rows={9} value={body} onChange={e=>B(e.target.value)} required maxLength={10000}/></label><div className="row"><button className="button">انتشار سفرنامه <Icon name="arrow"/></button><button type="button" className="button secondary" onClick={()=>save(false)}>ذخیره پیش‌نویس</button><button type="button" className="button secondary" onClick={()=>V(!preview)}>{preview?'بستن پیش‌نمایش':'پیش‌نمایش'}</button></div></form><aside className="panel"><Picture className="mini-cover" image={image}/><h2>{title||'تصویر جلد سفرنامه'}</h2>{preview&&<><p className="muted">{city}</p><p className="preserve">{body||'متن سفرنامه هنوز وارد نشده است.'}</p></>}</aside></div></div>;
}

