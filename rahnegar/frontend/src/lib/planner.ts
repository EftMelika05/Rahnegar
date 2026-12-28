import type {Place,Plan,Activity} from './data';
export const themes=['ترکیبی','تاریخی','طبیعت','خرید','تفریح','موزه','مذهبی','روستا'];
import {destinations,provinceOf,capitalOf} from './destinations';
export const cities=destinations.map(d=>d.name);
export {provinceOf,capitalOf};
export const money=(n:number)=>n.toLocaleString('fa-IR')+' تومان';
export const km=(a:{lat:number;lon:number},b:{lat:number;lon:number})=>{const r=Math.PI/180;const h=Math.sin((b.lat-a.lat)*r/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin((b.lon-a.lon)*r/2)**2;return 6371*2*Math.asin(Math.min(1,Math.sqrt(h)));};
export function candidates(city:string,outside:boolean,catalog:Place[]=[]){const province=provinceOf(city);return catalog.filter(p=>p.region===province&&(outside||p.city===capitalOf(province)));}
export function generatePlan(input:{city:string;start:string;end:string;days:number;budget:string;type:string;outside:boolean;themes:string[];dayThemes?:string[][];wanted:string[]}):Plan{
 throw new Error("تولید برنامه فقط از طریق سرویس برنامه‌ریز بک‌اند انجام می‌شود.");
}
export function publicPlans(stories:import('./data').Story[]){return stories.filter(s=>s.plan).map(s=>({...s.plan!,id:'shared-'+s.id,author:s.author}));}

export const isFood=(kind:string)=>kind==='کافه'||kind==='رستوران';
export const mealMatches=(p:{id:string;kind:string},kind:string)=>isFood(p.kind);
export const isMeal=(kind?:string)=>['صبحانه','ناهار','شام'].includes(kind||'');
export const themeIcon=(theme:string)=>({'ترکیبی':'✦','تاریخی':'🏛','طبیعت':'🌿','خرید':'🛍','تفریح':'🎡','موزه':'🖼','مذهبی':'◈','روستا':'⌂'} as Record<string,string>)[theme]||'✦';
// These are display/validation helpers, not a local scheduling engine.
export function replacementPlaces(plan:Plan,a:Activity,catalog:Place[]=[]){return candidates(plan.city,!!plan.outside,catalog).filter(p=>isMeal(a.kind)?isFood(p.kind):!isFood(p.kind));}
// The backend remains authoritative for place eligibility, routing and persistence.
export function validSchedule(plan:Plan,minDay=1){
 for(let day=minDay;day<=plan.days;day++){
  const list=plan.activities.filter(a=>a.day===day).slice().sort((a,b)=>a.time.localeCompare(b.time));
  if(!list.length||list.filter(a=>isMeal(a.kind)).map(a=>a.kind).join('|')!=='صبحانه|ناهار|شام')return false;
  for(let i=0;i<list.length;i++){const a=list[i];if(!a.time||!a.endTime||a.time>=a.endTime||a.time<'08:00'||a.endTime>'22:00'||(!a.place&&!isMeal(a.kind))||(i>0&&list[i-1].endTime!>a.time))return false;}
 }return true;
}
// Kept for legacy component signatures only. Do not invent missing server activities.
export function normalizeMeals(plan:Plan,_makeId:()=>string,_minDay=1):Plan{return plan;}

export function removeVisit(plan: Plan, id: string, minDay = 1): Plan {
  const activity = plan.activities.find((a) => a.id === id);
  if (!activity || isMeal(activity.kind) || activity.day < minDay) return plan;
  const activities = plan.activities.filter((a) => a.id !== id);
  const wanted = plan.wanted?.filter(
    (placeId) =>
      placeId !== activity.place ||
      activities.some((item) => item.place === placeId),
  );
  const missingWanted = plan.missingWanted?.filter(
    (item) => item.id !== activity.place,
  );
  return {
    ...plan,
    activities,
    wanted,
    missingWanted,
    warnings: missingWanted?.length
      ? plan.warnings
      : plan.warnings?.filter(
          (message) =>
            !message.includes("برخی مکان‌های ضروری به دلیل محدودیت زمانی"),
        ),
  };
}
