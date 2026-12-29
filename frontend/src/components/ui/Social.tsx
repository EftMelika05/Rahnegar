'use client';
import {formatDate} from '@/lib/jalali';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { brand, fa, type Story, type Plan, places } from '@/lib/data';
import { toggle, uid, useStore } from '@/lib/state';
import {Icon} from './Primitives';
import {Star} from 'lucide-react';
import styles from './Social.module.css';
// Until the interaction API is connected, controls must not claim any successful writes.
export function Save({id}:{id:string}) {
 const {notice}=useStore();return <button type="button" className="icon-button save" aria-label="ذخیره‌کردن" title="سرویس ذخیره هنوز متصل نیست" onClick={()=>notice('سرویس ذخیره هنوز به سرور متصل نشده است.')}><Icon name="bookmark"/></button>;
}
export function Like({story}:{story:Story}){const {notice}=useStore();return <button type="button" className="like" aria-label="پسندیدن" onClick={()=>notice('سرویس پسندیدن هنوز متصل نیست.')}><Icon name="heart"/>{fa(story.likes)}</button>;}
export function Comments({id,initial=[]}:{id:string;initial?:{id:string;name:string;body:string;rating?:number;createdAt?:string}[]}){
 return <section className="panel comments"><h2>دیدگاه‌ها <small>({fa(initial.length)})</small></h2>{initial.map(c=><div className="comment" key={c.id}><strong>{c.name}</strong><p>{c.body}</p>{c.rating&&<small>★ {fa(c.rating)} از ۵</small>}{c.createdAt&&<small> · {formatDate(c.createdAt)}</small>}</div>)}{!initial.length&&<p>هنوز دیدگاهی ثبت نشده است.</p>}<p className="muted">ثبت دیدگاه پس از اتصال سرویس مربوط فعال می‌شود.</p></section>;
}
