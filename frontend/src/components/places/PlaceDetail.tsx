'use client';
import Link from 'next/link';
import {useState} from 'react';
import {ArrowLeft, ArrowRight, Camera, Car, Compass, MapPin, Mountain, Footprints, Star, X, Maximize2} from 'lucide-react';
import {fa, places, plans} from '@/lib/data';
import {Comments, Picture, Save, Section, PlanCard} from '@/components/ui';
import {publicPlans} from '@/lib/planner';
import {useStore} from '@/lib/state';
import s from './PlaceDetail.module.css';
function FacilityIcon({name}:{name:string}){const Icon=name.includes('پارکینگ')?Car:name.includes('عکاسی')?Camera:name.includes('پیاده')||name.includes('مسیر')?Footprints:name.includes('چشم‌انداز')?Mountain:Compass;return <Icon size={22} strokeWidth={1.6}/>}
export function PlaceDetail({place:p}:{place:typeof places[number]}){
 const [zoom,setZoom]=useState(false);const [activePhoto,setActivePhoto]=useState(0);const {data}=useStore();
 const bbox=[p.lon-.025,p.lat-.015,p.lon+.025,p.lat+.015].join(',');
 const seedGallery:Record<string,string[]> = {
  masal:['masal','forest','hero'],
  uraman:['uraman','masal','catalog-culture'],
  eram:['eram','nasir','catalog-culture'],
  forest:['forest','masal','hero'],
  desert:['desert','hero','catalog-nature'],
  nasir:['nasir','eram','catalog-culture'],
  hafez:['eram','nasir','hero'],
  vakil:['nasir','eram','catalog-culture'],
  delgosha:['eram','masal','hero'],
  persepolis:['commons-persepolis','catalog-culture','hero'],
  'yazd-old':['desert','hero','catalog-culture'],
 };
 const userPhotos=[...data.published.filter(x=>x.status==='published'&&x.place===p.id).flatMap(x=>[...(x.photos||[]),...(x.journal||[]).map(j=>j.photo).filter((v):v is string=>!!v)]),...((p as typeof p & {images?:string[]}).images||[])].filter((x,i,a)=>a.indexOf(x)===i);
 const placePhotos=[...userPhotos,...(seedGallery[p.id]||[p.image]).filter(x=>x!==p.image||!userPhotos.includes(x))].filter((x,i,a)=>a.indexOf(x)===i);
 const active=placePhotos[Math.min(activePhoto,Math.max(0,placePhotos.length-1))]||p.image;
 function movePhoto(direction:number){setActivePhoto(i=>(i+direction+placePhotos.length)%Math.max(1,placePhotos.length));}
 const related=[...plans,...publicPlans(data.published.filter(x=>x.status==='published'))].filter((x,i,all)=>all.findIndex(y=>y.id===x.id)===i&&x.activities.some(a=>a.place===p.id));
 const mapUrl=p.approximateLocation?`https://www.openstreetmap.org/search?query=${encodeURIComponent(p.title+'، '+p.city+'، ایران')}`:`https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lon}#map=14/${p.lat}/${p.lon}`;
 return <div className={`wrap page ${s.root}`}><Link className={s.back} href="/places"><ArrowLeft size={17}/> بازگشت به مکان‌ها</Link>
 <section className={s.hero}><Picture image={p.image} alt={p.approximateLocation?'تصویر گرافیکی دسته‌بندی':'تصویر نمونه '+p.title}/><div className={s.heroBody}><span>{p.kind} · {p.region}</span><h1>{p.title}</h1><p><MapPin size={17}/>{p.address}</p></div><div className={s.heroActions}><Save id={'place:'+p.id}/><button type="button" aria-label="بزرگ‌نمایی تصویر" onClick={()=>setZoom(true)}><Maximize2 size={20}/></button></div></section>
 {zoom&&<dialog open className={`lightbox ${s.photoLightbox}`} onKeyDown={e=>{if(e.key==='Escape')setZoom(false);if(e.key==='ArrowLeft')movePhoto(1);if(e.key==='ArrowRight')movePhoto(-1);}}><button autoFocus className="button secondary" onClick={()=>setZoom(false)}><X size={18}/> بستن تصویر</button><div className={s.zoomStage}><button aria-label="عکس قبلی" onClick={()=>movePhoto(-1)}><ArrowRight/></button>{active.startsWith('data:')?<img src={active} alt={p.title}/>:<Picture image={active} alt={p.title}/>}<button aria-label="عکس بعدی" onClick={()=>movePhoto(1)}><ArrowLeft/></button></div><small>{activePhoto+1} / {placePhotos.length}</small></dialog>}
 {<section className={s.photoGallery}><div className={s.heading}><div><span className={s.kicker}>گالری مقصد</span><h2>تصاویر {p.title}</h2></div></div><div className={s.galleryMain}><button type="button" aria-label="عکس قبلی" onClick={()=>movePhoto(-1)} disabled={placePhotos.length<2}><ArrowRight/></button><div className={s.galleryImage} onClick={()=>setZoom(true)} role="button" tabIndex={0} onKeyDown={e=>{if(e.key==='Enter'||e.key===' ')setZoom(true);}}>{active.startsWith('data:')?<img src={active} alt={'تصویر '+p.title}/>:<Picture image={active} alt={'تصویر '+p.title}/>}<span><Maximize2 size={16}/> مشاهده در اندازه بزرگ</span></div><button type="button" aria-label="عکس بعدی" onClick={()=>movePhoto(1)} disabled={placePhotos.length<2}><ArrowLeft/></button></div><div className={s.galleryThumbs}>{placePhotos.map((photo,i)=><button type="button" key={i} className={i===activePhoto?s.thumbActive:''} aria-label={'نمایش عکس '+(i+1)} onClick={()=>setActivePhoto(i)}>{photo.startsWith('data:')?<img src={photo} alt=""/>:<Picture image={photo} alt=""/>}</button>)}</div><div className={s.galleryCount}>{activePhoto+1} از {placePhotos.length} تصویر</div></section>}
 <div className={s.bento}><section className={s.intro}><span className={s.kicker}>آشنایی با مقصد</span><h2>درباره {p.title}</h2><p>{p.description}</p></section><section className={s.rating}><Star size={25}/><span>امتیاز کاربران</span><strong>{p.rating?fa(p.rating)+' از ۵':'ثبت نشده'}</strong><span>سطح هزینه: {p.financialLevel}</span></section><section className={s.location}><MapPin size={23}/><span>موقعیت مقصد</span><strong>{p.city}</strong><small>{(p as typeof p & {insideCity?: boolean | null}).insideCity === null || (p as typeof p & {insideCity?: boolean | null}).insideCity === undefined ? (p.outsideCity ? 'خارج از مرکز استان' : 'مرکز استان') : (p as typeof p & {insideCity?: boolean | null}).insideCity ? 'داخل محدوده شهر' : 'خارج از محدوده شهر'}</small></section></div>
 <div className={s.details}><section className={s.facilities}><div className={s.heading}><div><span className={s.kicker}>پیش از بازدید</span><h2>امکانات و ویژگی‌ها</h2></div><Compass size={25}/></div><div className={s.facilityGrid}>{p.facilities.length?p.facilities.map(f=><article key={f.name}><span className={s.icon}><FacilityIcon name={f.name}/></span><div><h3>{f.name}</h3><p>{f.description||'توضیحات این ویژگی هنوز ثبت نشده است.'}</p></div></article>):<p>هنوز ویژگی‌ای ثبت نشده است.</p>}</div></section><section className={s.map}><h2>موقعیت روی نقشه</h2>{p.approximateLocation?<p>موقعیت دقیق ثبت نشده؛ نام مکان را روی نقشه جست‌وجو کن.</p>:<iframe loading="lazy" title={'نقشه '+p.title} src={'https://www.openstreetmap.org/export/embed.html?bbox='+bbox+'&layer=mapnik&marker='+p.lat+'%2C'+p.lon}/>}<a href={mapUrl} target="_blank" rel="noreferrer">مشاهده نقشه <ArrowLeft size={17}/></a></section></div>
 <Comments id={'place:'+p.id}/><Section title="پلن‌کارت‌های مرتبط" href="/plans">{related.length?<div className="grid">{related.map(x=><PlanCard key={x.id} plan={x}/>)}</div>:<p>هنوز پلن آماده‌ای برای این مکان وجود ندارد. <Link href="/builder">ساخت پلن اختصاصی</Link></p>}</Section></div>
}
