'use client';
import Link from 'next/link';
import styles from './Cards.module.css';
import {formatDate} from '@/lib/jalali';
import { authorProfileHref } from '@/lib/utils';
import { useState, type ReactNode } from 'react';
import { brand, fa, type Story, type Plan, places } from '@/lib/data';
import { toggle, uid, useStore } from '@/lib/state';
import {Icon,Picture} from '../ui/Primitives';
import {Save,Like} from '../ui/Social';
export function Card({href,image,title,meta,label,save,children,photo}:{href:string;image:string;photo?:string;title:string;meta:string;label?:string;save?:string;children?:ReactNode}) {
  return <article className={"card "+styles.editorial}><div className="card-photo"><Link tabIndex={-1} href={href} aria-label={title}>{photo?<img src={photo} alt={title}/>:<Picture image={image}/>}</Link>{label?.trim()&&<span className="photo-label">{label}</span>}{save&&<Save id={save}/>}</div><div className="card-body"><div className="card-meta"><Icon name="pin"/>{meta}</div><Link className="card-title" href={href}>{title}</Link>{children}</div></article>;
}
type PlaceCardData = typeof places[number] & { reviewCount?: number; ratingCount?: number };
export const PlaceCard=({place:p}:{place:PlaceCardData})=><Card href={'/places/'+p.id} image={p.image} title={p.title} meta={p.city+'، '+p.region} label={p.kind} save={'place:'+p.id}><p className="card-description">{p.description}</p><div className="card-bottom"><span>{p.rating > 0 ? `★ ${fa(p.rating)}${p.ratingCount ? ` (${fa(p.ratingCount)} امتیاز)` : ''}` : 'بدون امتیاز'}</span><Link href={'/places/'+p.id}>جزئیات <Icon name="arrow"/></Link></div></Card>;
export const PlanCard=({plan:p}:{plan:Plan})=><Card href={'/plans/'+p.id} image={p.image} title={p.title} meta={p.city} label={fa(p.days)+' روزه'} save={'plan:'+p.id}><p className="card-description">{p.description}</p><div className="card-bottom"><span>{p.type} · {p.budget}{p.author?' · ':''}{p.author&&<Link href={authorProfileHref(p.author)}>{p.author}</Link>}</span><Link href={'/plans/'+p.id}><Icon name="arrow"/><span className="sr-only">جزئیات</span></Link></div></Card>;
export const StoryCard=({story:s}:{story:Story})=><Card href={'/travelogues/'+s.id} image={s.image} photo={s.image?.startsWith('data:')?s.image:s.photos?.find(p=>p.startsWith('data:'))||s.journal?.find(j=>j.photo)?.photo} title={s.title} meta={s.city} save={'story:'+s.id}><p className="card-description">{s.summary||s.body||s.journal?.find(j=>j.text)?.text||'روایت تصویری سفر'}</p><div className="card-bottom"><span><Link href={authorProfileHref(s.author)}>{s.author}</Link><small className="story-date">انتشار: {formatDate(s.publishedAt||s.createdAt)}</small></span><Like story={s}/></div></Card>;
