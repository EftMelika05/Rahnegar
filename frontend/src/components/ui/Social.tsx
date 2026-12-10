'use client';
import {formatDate} from '@/lib/jalali';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { brand, fa, type Story, type Plan, places } from '@/lib/data';
import { toggle, uid, useStore } from '@/lib/state';
import {Icon} from './Primitives';
import {Star} from 'lucide-react';
import styles from './Social.module.css';
export function Save({id}:{id:string}) {
  const {data,update,notice}=useStore(); const on=data.saved.includes(id);
  return <button className={'icon-button save'+(on?' selected':'')} aria-label={on?'حذف از ذخیره‌ها':'ذخیره‌کردن'} aria-pressed={on} onClick={()=>{update(d=>({...d,saved:toggle(d.saved,id)}));notice(on?'از ذخیره‌ها حذف شد':'به ذخیره‌ها اضافه شد');}}><Icon name="bookmark"/></button>;
}
export function Like({story}:{story:Story}) {const {data,update}=useStore();const on=data.liked.includes(story.id);return <button className={'like'+(on?' selected':'')} aria-label="پسندیدن" aria-pressed={on} onClick={()=>update(d=>({...d,liked:toggle(d.liked,story.id)}))}><Icon name="heart"/>{fa(story.likes+Number(on))}</button>;}
export function Comments({id,initial=[]}:{id:string;initial?:{id:string;name:string;body:string;rating?:number;createdAt?:string}[]}) {
  const {data,update}=useStore();const [body,setBody]=useState('');const [rating,R]=useState(5);
  const list=[...initial,...(data.comments[id]||[])];
  return <section className="panel comments"><h2>دیدگاه‌ها <small>({fa(list.length)})</small></h2>{list.map(c=><div className="comment" key={c.id}><strong>{c.name}</strong><p>{c.body}</p>{c.rating&&<small>★ {fa(c.rating)} از ۵</small>}{c.createdAt&&<small> · {formatDate(c.createdAt)}</small>}</div>)}<form onSubmit={e=>{e.preventDefault();if(!body.trim())return;const comment={id:uid(),name:data.user?.name||'مسافر ره‌نگار',body:body.trim(),rating,createdAt:new Date().toISOString()};update(d=>({...d,comments:{...d.comments,[id]:[...(d.comments[id]||[]),comment]}}));setBody('');}}><fieldset className={styles.rating}><legend>تجربه‌ات چطور بود؟</legend><div className={styles.stars}>{[1,2,3,4,5].map(n=><button type="button" key={n} aria-label={`${fa(n)} از ۵`} data-filled={n<=rating} aria-pressed={rating===n} onClick={()=>R(n)}><Star size={30} fill={n<=rating?"currentColor":"none"}/></button>)}</div><small>{fa(rating)} از ۵</small></fieldset><label>دیدگاه شما<textarea required maxLength={600} value={body} onChange={e=>setBody(e.target.value)}/></label><button className="button">ارسال دیدگاه</button></form></section>;
}
