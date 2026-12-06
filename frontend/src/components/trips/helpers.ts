import {isMeal} from '@/lib/planner';
import {formatDate} from '@/lib/jalali';
import {resolvedCount} from '@/lib/tripFlow';
import {places, type Activity, type Plan} from '@/lib/data';
import type {Trip} from '@/lib/state';
export const budgets=['اقتصادی','معمولی','لوکس'];
export const types=['خانوادگی','دوستانه','دونفره'];
export const destinations=[...new Set(places.map(p=>p.region==='گیلان'?p.region:p.city))];
export const interests=[...new Set(places.map(p=>p.kind))];
export const date=formatDate;
export const count=(t:Trip)=>t.plan.activities.filter(a=>t.done.includes(a.id)).length;
export const percent=(t:Trip)=>t.plan.activities.length?Math.round(resolvedCount(t)*100/t.plan.activities.length):0;
export function move(list:Activity[],item:Activity,step:number) {
  const i=list.findIndex(a=>a.id===item.id), j=i+step;
  if(!list[j]||list[j].day!==item.day||isMeal(item.kind)||isMeal(list[j].kind))return list;
  const next=[...list];[next[i],next[j]]=[{...next[j],time:next[i].time,endTime:next[i].endTime},{...next[i],time:next[j].time,endTime:next[j].endTime}];return next;
}
export const valid=(p:Plan)=>p.title.trim()&&p.activities.length&&p.activities.every(a=>a.title.trim());
