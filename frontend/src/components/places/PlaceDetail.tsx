'use client';
import Link from 'next/link';
import {useState} from 'react';
import {ArrowLeft, Camera, Car, Compass, MapPin, Mountain, Footprints, Star, X, Maximize2} from 'lucide-react';
import {fa, places, plans} from '@/lib/data';
import {Comments, Picture, Save, Section, PlanCard} from '@/components/ui';
import {publicPlans} from '@/lib/planner';
import {useStore} from '@/lib/state';
import s from './PlaceDetail.module.css';
function FacilityIcon({name}:{name:string}){const Icon=name.includes('پارکینگ')?Car:name.includes('عکاسی')?Camera:name.includes('پیاده')||name.includes('مسیر')?Footprints:name.includes('چشم‌انداز')?Mountain:Compass;return <Icon size={22} strokeWidth={1.6}/>}
export function PlaceDetail({place:p}:{place:typeof places[number]}){
 const [zoom,setZoom]=useState(false);const {data}=useStore();
 const bbox=[p.lon-.025,p.lat-.015,p.lon+.025,p.lat+.015].join(',');
 const related=[...plans,...publicPlans(data.published.filter(x=>x.status==='published'))].filter((x,i,all)=>all.findIndex(y=>y.id===x.id)===i&&x.activities.some(a=>a.place===p.id));
 const mapUrl=p.approximateLocation?`https://www.openstreetmap.org/search?query=${encodeURIComponent(p.title+'، '+p.city+'، ایران')}`:`https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lon}#map=14/${p.lat}/${p.lon}`;
 return <div className={`wrap page ${s.root}`}><Link className={s.back} href="/places"><ArrowLeft size={17}/> بازگشت به مکان‌ها</Link>
 <section className={s.hero}><Picture image={p.image} alt={p.approximateLocation?'تصویر گرافیکی دسته‌بندی':'تصویر نمونه '+p.title}/><div className={s.heroBody}><span>{p.kind} · {p.region}</span><h1>{p.title}</h1><p><MapPin size={17}/>{p.address}</p></div><div className={s.heroActions}><Save id={'place:'+p.id}/><button type="button" aria-label="بزرگ‌نمایی تصویر" onClick={()=>setZoom(true)}><Maximize2 size={20}/></button></div></section>
 {zoom&&<dialog open className="lightbox" onKeyDown={e=>{if(e.key==='Escape')setZoom(false)}}><button autoFocus className="button secondary" onClick={()=>setZoom(false)}><X size={18}/> بستن تصویر</button><Picture image={p.image} alt={p.title}/></dialog>}
 <div className={s.bento}><section className={s.intro}><span className={s.kicker}>آشنایی با مقصد</span><h2>درباره {p.title}</h2><p>{p.description}</p></section><section className={s.rating}><Star size={25}/><span>امتیاز نمونه</span><strong>{p.rating?fa(p.rating)+' از ۵':'ثبت نشده'}</strong><span>سطح هزینه نمونه: {p.financialLevel}</span></section><section className={s.location}><MapPin size={23}/><span>موقعیت مقصد</span><strong>{p.city}</strong><small>{p.outsideCity?'خارج از مرکز استان':'مرکز استان'}</small></section></div>
 <div className={s.details}><section className={s.facilities}><div className={s.heading}><div><span className={s.kicker}>پیش از بازدید</span><h2>امکانات و ویژگی‌ها</h2></div><Compass size={25}/></div><div className={s.facilityGrid}>{p.facilities.length?p.facilities.map(f=><article key={f.name}><span className={s.icon}><FacilityIcon name={f.name}/></span><div><h3>{f.name}</h3><p>{f.description||'توضیحات این ویژگی هنوز ثبت نشده است.'}</p></div></article>):<p>هنوز ویژگی‌ای ثبت نشده است.</p>}</div></section><section className={s.map}><h2>موقعیت روی نقشه</h2>{p.approximateLocation?<p>موقعیت دقیق ثبت نشده؛ نام مکان را روی نقشه جست‌وجو کن.</p>:<iframe loading="lazy" title={'نقشه '+p.title} src={'https://www.openstreetmap.org/export/embed.html?bbox='+bbox+'&layer=mapnik&marker='+p.lat+'%2C'+p.lon}/>}<a href={mapUrl} target="_blank" rel="noreferrer">مشاهده نقشه <ArrowLeft size={17}/></a></section></div>
 <Comments id={'place:'+p.id}/><Section title="پلن‌کارت‌های مرتبط" href="/plans">{related.length?<div className="grid">{related.map(x=><PlanCard key={x.id} plan={x}/>)}</div>:<p>هنوز پلن آماده‌ای برای این مکان وجود ندارد. <Link href="/builder">ساخت پلن اختصاصی</Link></p>}</Section></div>
}
