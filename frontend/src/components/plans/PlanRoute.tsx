'use client';
import {plans} from '@/lib/data';
import {publicPlans} from '@/lib/planner';
import {useStore} from '@/lib/state';
import {Empty} from '@/components/ui';
import {PlanDetail} from './PlanDetail';
export function PlanRoute({slug}:{slug:string}){const {data,ready}=useStore();const p=[...plans,...data.custom,...publicPlans(data.published)].find(x=>x.id===slug);return p?<PlanDetail plan={p}/>:<div className="wrap page"><Empty>{ready?'برنامه پیدا نشد.':'در حال بارگذاری…'}</Empty></div>}
