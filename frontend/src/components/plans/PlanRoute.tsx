'use client';
import {plans} from '@/lib/data';
import {publicPlans} from '@/lib/planner';
import {useStore} from '@/lib/state';
import {Empty,Action} from '@/components/ui';
import {PlanDetail} from './PlanDetail';
export function PlanRoute({slug}:{slug:string}){const {data,ready}=useStore();const p=[...plans,...data.custom,...publicPlans(data.published)].find(x=>x.id===slug);return p?<PlanDetail plan={p}/>:<div className="wrap page"><Empty>{ready?<><p>برنامه پیدا نشد یا حذف شده است.</p><Action href="/plans">مشاهده برنامه‌ها</Action></>:'در حال بارگذاری…'}</Empty></div>}
