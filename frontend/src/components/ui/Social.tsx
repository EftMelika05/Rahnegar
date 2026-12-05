'use client';
import {formatDate} from '@/lib/jalali';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { brand, fa, type Story, type Plan, places } from '@/lib/data';
import { toggle, uid, useStore } from '@/lib/state';
import {Icon} from './Primitives';
export function Save({id}:{id:string}) {
  const {data,update,notice}=useStore(); const on=data.saved.includes(id);
  return <button className={'icon-button save'+(on?' selected':'')} aria-label={on?'حذف از ذخیره‌ها':'ذخیره‌کردن'} aria-pressed={on} onClick={()=>{update(d=>({...d,saved:toggle(d.saved,id)}));notice(on?'از ذخیره‌ها حذف شد':'به ذخیره‌ها اضافه شد');}}><Icon name="bookmark"/></button>;
}
export function Like({story}:{story:Story}) {const {data,update}=useStore();const on=data.liked.includes(story.id);return <button className={'like'+(on?' selected':'')} aria-label="پسندیدن" aria-pressed={on} onClick={()=>update(d=>({...d,liked:toggle(d.liked,story.id)}))}><Icon name="heart"/>{fa(story.likes+Number(on))}</button>;}
export function Comments({id,initial=[]}:{id:string;initial?:{id:string;name:string;body:string;rating?:number;createdAt?:string}[]}) {
  const {data,update}=useStore();const [body,setBody]=useState('');const [rating,R]=useState(5);
  const list=[...initial,...(data.comments[id]||[])];
  return <section className="panel comments"><h2>دیدگاه‌ها <small>({fa(list.length)})</small></h2>{list.map(c=><div className="comment" key={c.id}><strong>{c.name}</strong><p>{c.body}</p>{c.rating&&<small>★ {fa(c.rating)} از ۵</small>}{c.createdAt&&<small> · {formatDate(c.createdAt)}</small>}</div>)}<form onSubmit={e=>{e.preventDefault();if(!body.trim())return;const comment={id:uid(),name:data.user?.name||'مسافر ره‌نگار',body:body.trim(),rating,createdAt:new Date().toISOString()};update(d=>({...d,comments:{...d.comments,[id]:[...(d.comments[id]||[]),comment]}}));setBody('');}}><label>امتیاز<select value={rating} onChange={e=>R(Number(e.target.value))}>{[5,4,3,2,1].map(n=><option key={n} value={n}>{fa(n)} از ۵</option>)}</select></label><label>دیدگاه شما<textarea required maxLength={600} value={body} onChange={e=>setBody(e.target.value)}/></label><button className="button">ارسال دیدگاه</button></form></section>;
}
