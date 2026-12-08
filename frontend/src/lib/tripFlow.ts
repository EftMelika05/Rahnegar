import type {Trip} from './state';
import type {Plan,Story} from './data';
export const terminal=(t:Trip,id:string)=>t.done.includes(id)||!!t.skipped?.includes(id);
export function dayResolved(t:Trip,day:number){return t.plan.activities.filter(a=>a.day===day).every(a=>terminal(t,a.id));}
// Migrate older trips to the first unresolved day, never by wall-clock date.
export function currentDay(t:Trip){if(t.currentDay&&Number.isInteger(t.currentDay))return Math.min(t.plan.days,Math.max(1,t.currentDay));for(let d=1;d<=t.plan.days;d++)if(!dayResolved(t,d))return d;return Math.max(1,t.plan.days);}
export function setActivity(t:Trip,id:string,status:'done'|'skipped'|'pending'):Trip{if(!t.plan.activities.some(a=>a.id===id&&a.day===currentDay(t)))return t;return {...t,currentDay:currentDay(t),done:[...t.done.filter(x=>x!==id),...(status==='done'?[id]:[])],skipped:[...(t.skipped||[]).filter(x=>x!==id),...(status==='skipped'?[id]:[])]};}
export function advance(t:Trip):Trip{const d=currentDay(t);return d<t.plan.days&&dayResolved(t,d)?{...t,currentDay:d+1}:t;}
export const resolvedCount=(t:Trip)=>t.plan.activities.filter(a=>terminal(t,a.id)).length;
export const allResolved=(t:Trip)=>t.plan.activities.every(a=>terminal(t,a.id));
export function clonePlan(p:Plan,newId:boolean,makeId:()=>string):Plan{return {...p,id:newId?makeId():p.id,author:newId?undefined:p.author,wanted:p.wanted?[...p.wanted]:undefined,themes:p.themes?[...p.themes]:undefined,dayThemes:p.dayThemes?.map(a=>[...a]),activities:p.activities.map(a=>({...a,id:newId?makeId():a.id}))};}
export function newTrip(p:Plan,makeId:()=>string):Trip{return {id:makeId(),plan:clonePlan(p,false,makeId),done:[],skipped:[],currentDay:1,started:new Date().toISOString(),memories:{},expenses:[],packing:[],packingItems:[],ratings:{}};}

export const defaultPacking=['مدارک سفر','شارژر و پاوربانک','لباس مناسب','دارو و لوازم شخصی','بطری آب'];
export function packingList(t:Trip){return [...new Set([...defaultPacking,...(t.packingItems||[])])].filter(p=>!t.removedPacking?.includes(p));}
export function addPacking(t:Trip,value:string):Trip{const p=value.trim();if(!p||packingList(t).includes(p))return t;return {...t,packingItems:[...new Set([...(t.packingItems||[]),p])],removedPacking:(t.removedPacking||[]).filter(y=>y!==p)};}
export function removePacking(t:Trip,p:string):Trip{return {...t,packing:(t.packing||[]).filter(y=>y!==p),removedPacking:[...new Set([...(t.removedPacking||[]),p])]};}
export function togglePacking(t:Trip,p:string):Trip{if(!packingList(t).includes(p))return t;return {...t,packing:t.packing?.includes(p)?t.packing.filter(x=>x!==p):[...(t.packing||[]),p]};}
export function resetPacking(t:Trip):Trip{return {...t,packing:[],packingItems:[],removedPacking:[]};}
export function completeTrip(t:Trip,author:string,makeId:()=>string,now=new Date().toISOString()):{trip:Trip;story:Story}|null{
 if(currentDay(t)!==t.plan.days||!allResolved(t))return null;
 const journal=t.plan.activities.filter(a=>t.done.includes(a.id)||t.memories?.[a.id]?.text?.trim()||t.memories?.[a.id]?.photo).map(a=>({day:a.day,title:a.title,text:t.memories?.[a.id]?.text||'',photo:t.memories?.[a.id]?.photo}));
 return {trip:{...t,finished:now,currentDay:currentDay(t)},story:{id:makeId(),createdAt:now,status:'draft',title:t.plan.title,city:t.plan.city,author,image:t.plan.image,body:journal.map(a=>`روز ${a.day.toLocaleString('fa-IR')} · ${a.title}\n${a.text}`).join('\n\n')||'خاطرات سفر من',likes:0,trip:t.id,journal,plan:clonePlan(t.plan,false,makeId)}};
}

export function visitedPlaceIds(t:Trip):string[]{return [...new Set(t.plan.activities.filter(a=>t.done.includes(a.id)&&a.place).map(a=>a.place!))];}
