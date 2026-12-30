'use client';
import {formatDate} from '@/lib/jalali';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { brand, fa, type Story, type Plan, places } from '@/lib/data';
import { toggle, uid, useStore } from '@/lib/state';
import {likeStory} from '@/lib/travelogues-api';
import {useSaved} from '@/lib/use-saved';
import {Icon} from './Primitives';
import {Star} from 'lucide-react';
import styles from './Social.module.css';
// Until the interaction API is connected, controls must not claim any successful writes.
export function Save({id}:{id:string}) {
 const {saved,busy,toggle}=useSaved(id);
 return <button type="button" className="icon-button save" aria-pressed={saved} aria-label={saved?'حذف از ذخیره‌ها':'ذخیره‌کردن'} title={saved?'ذخیره شده':'ذخیره‌کردن'} disabled={busy} onClick={toggle}><Icon name="bookmark"/></button>;
}
export function Like({story}:{story:Story}){
 const {notice,data}=useStore();const [state,set]=useState({likes:story.likes,liked:!!story.liked});const [busy,setBusy]=useState(false);
 async function press(){
  if(!data.user)return notice('برای پسندیدن وارد حساب شو.');
  if(story.status==='draft'||busy)return;
  setBusy(true);
  try{set(await likeStory(story.id,!state.liked));}catch(e){notice(e instanceof Error?e.message:'ثبت پسند ناموفق بود.');}finally{setBusy(false);}
 }
 return <button type="button" className="like" aria-pressed={state.liked} aria-label="پسندیدن" onClick={press}><Icon name="heart"/>{fa(state.likes)}</button>;
}
export function Comments({id,initial=[]}:{id:string;initial?:{id:string;name:string;body:string;rating?:number;createdAt?:string}[]}){
 return <section className="panel comments"><h2>دیدگاه‌ها <small>({fa(initial.length)})</small></h2>{initial.map(c=><div className="comment" key={c.id}><strong>{c.name}</strong><p>{c.body}</p>{c.rating&&<small>★ {fa(c.rating)} از ۵</small>}{c.createdAt&&<small> · {formatDate(c.createdAt)}</small>}</div>)}{!initial.length&&<p>هنوز دیدگاهی ثبت نشده است.</p>}<p className="muted">ثبت دیدگاه پس از اتصال سرویس مربوط فعال می‌شود.</p></section>;
}
