'use client';
import Link from 'next/link';
import { useState } from 'react';
import { fa, places, plans, stories, type Story, type Plan } from '@/lib/data';
import { Action, Comments, Empty, Heading, Icon, Like, Options, Picture, PlaceCard, PlanCard, Save, Section, StoryCard } from '@/components/ui';
import { useStore } from '@/lib/state';
const categories=['همه','طبیعت','روستا','تاریخی'];
const match=(value:string,q:string)=>value.replace(/[يى]/g,'ی').replace(/ك/g,'ک').includes(q.trim().replace(/[يى]/g,'ی').replace(/ك/g,'ک'));
export function PlaceDetail({place:p}:{place:typeof places[number]}) {
  const [zoom,setZoom]=useState(false);
  const bbox=[p.lon-.025,p.lat-.015,p.lon+.025,p.lat+.015].join(',');
  const {data}=useStore();const related=[...stories,...data.published].filter(s=>s.place===p.id||s.plan?.activities.some(a=>a.place===p.id));
  return <div className="wrap page"><Link className="back" href="/places">بازگشت به مکان‌ها</Link><Heading eyebrow={p.kind+' · '+p.region} title={p.title} description={p.address}><Save id={'place:'+p.id}/></Heading>
    <button className="gallery" onClick={()=>setZoom(true)} aria-label="نمایش تصویر بزرگ"><Picture image={p.image} alt={'تصویر الهام‌گرفته از '+p.title}/><span>بزرگ‌نمایی تصویر</span></button>
    {zoom&&<dialog open className="lightbox" onKeyDown={e=>{if(e.key==='Escape')setZoom(false)}}><button autoFocus className="button secondary" onClick={()=>setZoom(false)}>بستن ×</button><Picture image={p.image} alt={p.title}/></dialog>}
    <div className="split"><section className="panel"><h2>درباره مقصد</h2><div className="rating">★ {fa(p.rating)} <small>امتیاز نمونه</small></div><p>{p.description}</p><div className="chips"><span className="chip">سطح مالی نمونه: {p.financialLevel}</span><span className="chip">{p.outsideCity?'خارج از بافت شهری':'داخل شهر'}</span></div><h3>ویژگی‌ها و امکانات</h3><div className="chips">{p.features.map(f=><span className="chip" key={f}>{f}</span>)}</div></section><section className="panel"><h2>موقعیت روی نقشه</h2><iframe loading="lazy" title={'نقشه '+p.title} src={'https://www.openstreetmap.org/export/embed.html?bbox='+bbox+'&layer=mapnik&marker='+p.lat+'%2C'+p.lon}/><a href={'https://www.openstreetmap.org/?mlat='+p.lat+'&mlon='+p.lon+'#map=14/'+p.lat+'/'+p.lon} target="_blank" rel="noreferrer">باز کردن نقشه ↗</a></section></div>
    <Comments id={'place:'+p.id} initial={[{id:'sample',name:'مسافر نمونه',body:'صبح زود خلوت‌تر بود و فرصت بیشتری برای قدم‌زدن داشتیم.'}]}/>
    {related.length>0&&<Section title="سفرنامه‌های مرتبط"><div className="grid">{related.map(s=><StoryCard key={s.id} story={s}/>)}</div></Section>}</div>;
}
