import {places,type Plan,type Activity} from './data';
export const themes=['ترکیبی','تاریخی','طبیعت','خرید','تفریح'];
export const cities=[...new Set(places.map(p=>p.city)),'گیلان'];
export const money=(n:number)=>n.toLocaleString('fa-IR')+' تومان';
export const km=(a:{lat:number;lon:number},b:{lat:number;lon:number})=>{const r=Math.PI/180;const h=Math.sin((b.lat-a.lat)*r/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin((b.lon-a.lon)*r/2)**2;return 6371*2*Math.asin(Math.min(1,Math.sqrt(h)));};
export function candidates(city:string,outside:boolean){return places.filter(p=>(p.city===city&&!p.outsideCity)||(outside&&(p.city===city||p.region===city||places.some(q=>q.city===city&&q.region===p.region)))||(p.region===city));}
export function generatePlan(input:{city:string;start:string;end:string;days:number;budget:string;type:string;transport:string;outside:boolean;themes:string[];dayThemes?:string[][];wanted:string[]}):Plan{
 const pool=candidates(input.city,input.outside), unused=[...pool]; const activities:Activity[]=[];
 
 const add=(day:number,title:string,time:string,kind:string,place?:string,distance?:number)=>activities.push({id:crypto.randomUUID(),day,title,time,endTime:({ '08:00':'09:00','09:30':'11:30','12:30':'13:30','14:00':'16:00','19:00':'20:00'} as Record<string,string>)[time],kind,duration:kind==='گردش'?'۲ ساعت':'۱ ساعت',place,distance});
 for(let day=1;day<=input.days;day++){
  const selectedThemes=input.dayThemes?.[day-1]?.length?input.dayThemes[day-1]:[input.themes[day-1]||'ترکیبی'];const theme=selectedThemes[0];
  const pick=(near?:typeof pool[number])=>{unused.sort((a,b)=>{const score=(p:typeof pool[number])=> (input.wanted.includes(p.id)?-1000:0)+(selectedThemes.includes(p.kind)?-100:0)+(p.financialLevel===input.budget?-20:0)+(near?km(near,p)*(input.transport==='خودروی شخصی'?1:3):0);return score(a)-score(b)});return unused.shift();};
  const a=pick(),b=pick(a); const fallback=theme==='خرید'?'گشت بازار و خرید محلی':theme==='طبیعت'?'پیاده‌روی در فضای باز':theme==='تاریخی'?'گشت بافت تاریخی': 'گشت آزاد در محله';
  add(day,'صبحانه در نزدیکی محل اقامت','08:00','صبحانه'); add(day,a?.title||fallback,'09:30','گردش',a?.id); add(day,'ناهار محلی نزدیک مسیر','12:30','ناهار'); add(day,b?.title||fallback,'14:00','گردش',b?.id,a&&b?Math.round(km(a,b)*10)/10:undefined); add(day,'شام و مرور خاطرات روز','19:00','شام');
 }
 return {...input,id:crypto.randomUUID(),title:'سفر به '+input.city,image:pool[0]?.image||'hero',description:'برنامه پیشنهادی روزانه · فاصله‌ها مستقیم و تقریبی هستند.',activities};
}

export function publicPlans(stories:import('./data').Story[]){return stories.filter(s=>s.plan).map(s=>({...s.plan!,id:'shared-'+s.id,author:s.author}));}
