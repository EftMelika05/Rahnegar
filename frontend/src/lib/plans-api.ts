import { apiRequest } from './api-client';
import { postWithCsrf } from './auth-api';
import type { Activity, Plan } from './data';
// Contract from the supplied plans.zip. Main does not yet mount these endpoints.
export type PlanInput = {city:string;start:string;end:string;days:number;budget:string;type:string;outside:boolean;themes:string[];dayThemes:string[][];wanted:number[]};
type BackendPlan=Omit<Plan,'id'|'activities'|'wanted'|'image'> & {id:string|number;image?:string|null;activities?: (Omit<Activity,'id'|'place'> & {id:string|number;place?:string|number|null})[];wanted?: (string|number)[]};
export function mapPlan(raw:BackendPlan):Plan {
 if(!raw||raw.id===undefined||typeof raw.title!=='string'||!Number.isInteger(Number(raw.days))||Number(raw.days)<1)throw Error('ساختار برنامه دریافتی معتبر نیست.');
 return {...raw,id:String(raw.id),days:Number(raw.days),image:raw.image||'hero',description:raw.description||'',activities:(raw.activities||[]).map(a=>({...a,id:String(a.id),place:a.place===null||a.place===undefined?undefined:String(a.place)})),wanted:(raw.wanted||[]).map(String)};
}
export async function generatePlanFromServer(input:PlanInput){
 const result=await postWithCsrf<{success:boolean;plan:BackendPlan;message?:string}>('plans/generate',input);
 if(!result?.success||!result.plan||!Array.isArray(result.plan.activities))throw Error(result?.message||'ساخت برنامه سفر ناموفق بود.');
 return mapPlan(result.plan);
}
export async function savePlanToServer(plan:Plan){
 const result=await postWithCsrf<{success:boolean;plan_card_id:number|string;message?:string}>('plans/save',{plan});
 if(!result?.success||!Number.isSafeInteger(Number(result.plan_card_id))||Number(result.plan_card_id)<=0)throw Error(result?.message||'ذخیره برنامه ناموفق بود.');
 return String(result.plan_card_id);
}
export async function getPlanFromServer(id:string,signal?:AbortSignal){
 if(!/^\d+$/.test(id))throw Error('شناسه برنامه معتبر نیست.');
 const result=await apiRequest<{success:boolean;plan:BackendPlan;message?:string}>(`plans/${id}`,{signal});
 if(!result?.success||!result.plan)throw Error(result?.message||'اطلاعات برنامه دریافت نشد.');return mapPlan(result.plan);
}
export async function getPublicPlans(filters:{province?:string;budget?:string;type?:string}={},signal?:AbortSignal){
 const result=await apiRequest<{success:boolean;plans:BackendPlan[];pagination:{page:number;totalPages:number;total:number};message?:string}>('plans/public',{signal,params:{...filters,page_size:30}});
 if(!result?.success||!Array.isArray(result.plans))throw Error(result?.message||'دریافت برنامه‌ها ناموفق بود.');return {plans:result.plans.map(mapPlan),pagination:result.pagination};
}
