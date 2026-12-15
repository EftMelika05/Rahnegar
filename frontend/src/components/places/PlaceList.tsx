'use client';
import s from './PlaceList.module.css';
import {useEffect,useState} from 'react';
import {fa} from '@/lib/data';
import {getProvinces,getCategories,getPlaces,budgetLabels} from '@/lib/places-api';
import {useApiResource} from '@/lib/use-api-resource';
import {Icon,Options,PlaceCard} from '@/components/ui';
import {ApiStatus} from '@/components/ui/ApiStatus';
export function PlaceList(){
 const [q,Q]=useState(''),[search,setSearch]=useState(''),[province,P]=useState(''),[category,C]=useState(''),[budget,B]=useState(''),[sort,O]=useState(false);
 useEffect(()=>{const timer=setTimeout(()=>setSearch(q.trim()),250);return ()=>clearTimeout(timer)},[q]);
 const provinces=useApiResource('places-provinces',signal=>getProvinces(signal)),categories=useApiResource('places-categories',signal=>getCategories(signal));
 const filters={search,province_id:province?Number(province):undefined,category_id:category?Number(category):undefined,budget_level:budget||undefined};
 const resource=useApiResource(JSON.stringify(filters),signal=>getPlaces(filters,signal));
 const list=[...(resource.data||[])];if(sort)list.sort((a,b)=>b.rating-a.rating);
 const reset=()=>{Q('');setSearch('');P('');C('');B('');O(false)};
 return <div className={`wrap page ${s.root}`}><header className={s.hero}><span>مقصدهای ایران</span><h1>کشف مکان‌ها</h1><p>از کوهپایه‌های گیلان تا باغ‌های شیراز، مقصد بعدی‌ات را پیدا کن.</p></header>
 <div className="filter"><label className="search"><Icon name="search"/><input aria-label="جست‌وجوی مکان" placeholder="نام مکان یا شهر…" value={q} onChange={e=>Q(e.target.value)}/></label><select aria-label="فیلتر استان" value={province} onChange={e=>P(e.target.value)}><option value="">همه استان‌ها</option>{(provinces.data||[]).map(p=><option key={p.province_id} value={p.province_id}>{p.name}</option>)}</select><select aria-label="سطح مالی" value={budget} onChange={e=>B(e.target.value)}><option value="">همه سطوح</option>{Object.entries(budgetLabels).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select><button className="button secondary" aria-pressed={sort} onClick={()=>O(!sort)}>{sort?'ترتیب پیش‌فرض':'بالاترین امتیاز'}</button><button className="button secondary" onClick={reset}>پاک کردن فیلترها</button></div>
 <ApiStatus loading={provinces.loading||categories.loading} error={provinces.error||categories.error} retry={()=>{provinces.retry();categories.retry()}}/>
 <div className="chips"><button className={!category?'chip on':'chip'} aria-pressed={!category} onClick={()=>C('')}>همه</button>{(categories.data||[]).map(c=><button key={c.category_id} className={category===String(c.category_id)?'chip on':'chip'} aria-pressed={category===String(c.category_id)} onClick={()=>C(String(c.category_id))}>{c.name}</button>)}</div>
 <ApiStatus loading={resource.loading} error={resource.error} empty={resource.data?.length===0?'مکانی با این فیلترها پیدا نشد.':''} retry={resource.retry}/>{list.length>0&&<><p className="muted">{fa(list.length)} مکان دریافت‌شده{list.length===100?' · برای نتایج بیشتر فیلترها را محدود کن.':''}</p><div className="grid">{list.map(p=><PlaceCard key={p.id} place={p}/>)}</div></>}</div>;
}
