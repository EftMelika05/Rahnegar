'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { fa, places, plans, stories, type Activity, type Plan } from '@/lib/data';
import { put, toggle, uid, useStore, type Trip } from '@/lib/state';
import { Action, Empty, Heading, Icon, Options, Picture, PlaceCard, PlanCard, StoryCard } from '@/components/ui';

import {move} from './helpers';
import {candidates,themes} from '@/lib/planner';
export function ActivityEditor({plan,onChange,minDay=1}:{plan:Plan;onChange:(plan:Plan)=>void;minDay?:number}) {
  function change(id:string,patch:Partial<Activity>) {onChange({...plan,activities:plan.activities.map(a=>a.id===id?{...a,...patch}:a)});}
  return <div className="activity-editor">{minDay===1&&<label>نام برنامه<input required value={plan.title} onChange={e=>onChange({...plan,title:e.target.value})}/></label>}
  {Array.from({length:plan.days},(_,i)=>{const day=i+1;if(day<minDay)return null;const list=plan.activities.filter(a=>a.day===day);return <fieldset key={day}><legend>روز {fa(day)}</legend><div className="day-theme-picker"><small>تم‌های روز</small><div className="chips">{themes.map(theme=>{const selected=plan.dayThemes?.[day-1]||[plan.themes?.[day-1]||'ترکیبی'];return <button key={theme} type="button" className={'chip '+(selected.includes(theme)?'on':'')} onClick={()=>{const next=Array.from({length:plan.days},(_,i)=>plan.dayThemes?.[i]||[plan.themes?.[i]||'ترکیبی']);const old=next[day-1];const updated=theme==='ترکیبی'?['ترکیبی']:old.includes(theme)?old.filter(x=>x!==theme):[...old.filter(x=>x!=='ترکیبی'),theme];next[day-1]=updated.length?updated:['ترکیبی'];onChange({...plan,dayThemes:next,themes:next.map(x=>x.join('، '))})}}>{theme}</button>})}</div></div>{list.map((a,index)=><div className="activity-edit" key={a.id}>
    <label>فعالیت<input required value={a.title} onChange={e=>change(a.id,{title:e.target.value})}/></label><label>ساعت<input aria-label="ساعت" type="time" value={a.time} onChange={e=>change(a.id,{time:e.target.value})}/></label><label>ساعت پایان<input type="time" value={a.endTime||''} onChange={e=>change(a.id,{endTime:e.target.value})}/></label>
    <label>مکان<select value={a.place||''} onChange={e=>{const p=places.find(x=>x.id===e.target.value);change(a.id,{place:p?.id,title:p?.title||a.title,distance:undefined})}}><option value="">فعالیت آزاد</option>{candidates(plan.city,!!plan.outside).map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label>{a.distance!==undefined&&<small>فاصله مستقیم: {fa(a.distance)} کیلومتر</small>}<div className="row"><button type="button" className="icon-button" aria-label="جابجایی به بالا" disabled={index===0} onClick={()=>onChange({...plan,activities:move(plan.activities,a,-1)})}>↑</button><button type="button" className="icon-button" aria-label="جابجایی به پایین" disabled={index===list.length-1} onClick={()=>onChange({...plan,activities:move(plan.activities,a,1)})}>↓</button><button type="button" className="icon-button" aria-label="حذف فعالیت" onClick={()=>onChange({...plan,activities:plan.activities.filter(x=>x.id!==a.id)})}>×</button></div>
  </div>)}<button type="button" className="button secondary" onClick={()=>onChange({...plan,activities:[...plan.activities,{id:uid(),title:'',time:'09:00',endTime:'10:00',duration:'۱ ساعت',day}].sort((a,b)=>a.day-b.day)})}><Icon name="plus"/> افزودن فعالیت</button></fieldset>})}</div>;
}
