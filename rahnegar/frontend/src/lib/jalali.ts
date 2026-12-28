// Calendar-only values remain ISO Gregorian; the presentation is Persian/Jalali.
const partsFormatter = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn',{timeZone:'UTC',year:'numeric',month:'numeric',day:'numeric'});
const displayFormatter = new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-arabext',{timeZone:'Asia/Tehran',year:'numeric',month:'long',day:'numeric'});
export const months=['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
export const digits=(v:string|number)=>String(v).replace(/[0-9]/g,x=>'۰۱۲۳۴۵۶۷۸۹'[Number(x)]);
export function jalaliParts(iso:string){const d=new Date(iso.length===10?iso+'T12:00:00Z':iso);if(!Number.isFinite(d.getTime()))return null;const p=partsFormatter.formatToParts(d);return {year:Number(p.find(x=>x.type==='year')?.value),month:Number(p.find(x=>x.type==='month')?.value),day:Number(p.find(x=>x.type==='day')?.value)}}
export function fromJalali(year:number,month:number,day:number):string|null{if(!Number.isInteger(year)||month<1||month>12||day<1||day>31)return null;const start=Date.UTC(year+621,2,18);for(let i=0;i<370;i++){const iso=new Date(start+i*86400000).toISOString().slice(0,10),p=jalaliParts(iso);if(p&&p.year===year&&p.month===month&&p.day===day)return iso;}return null;}
export function monthLength(y:number,m:number){return m<=6?31:m<=11?30:fromJalali(y,12,30)?30:29;}
export function formatDate(value?:string){if(!value)return '—';const d=new Date(value.length===10?value+'T12:00:00Z':value);return Number.isFinite(d.getTime())?displayFormatter.format(d):'—';}
export function todayISO(){const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());return ['year','month','day'].map(k=>p.find(x=>x.type===k)?.value).join('-');}
export function addDays(iso:string,n:number){return new Date(Date.parse(iso+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);}

export function dateRangeFromStart(start:string,days:number){return {start,end:addDays(start,Math.max(1,Math.trunc(days))-1)};}
