import {Suspense} from 'react';
import {PlanList} from '@/components/plans/PlanList';
export default function Page(){return <Suspense fallback={<div className="wrap page">در حال بارگذاری…</div>}><PlanList/></Suspense>}
