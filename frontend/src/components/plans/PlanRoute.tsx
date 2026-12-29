'use client';
import {getPlanFromServer} from '@/lib/plans-api';
import {getPlace} from '@/lib/places-api';
import {useApiResource} from '@/lib/use-api-resource';
import {ApiStatus} from '@/components/ui/ApiStatus';
import {Action} from '@/components/ui';
import {PlanDetail} from './PlanDetail';
export function PlanRoute({slug}:{slug:string}){
 const resource=useApiResource(`plan:${slug}`,signal=>getPlanFromServer(slug,signal));
 const ids=[...new Set((resource.data?.activities||[]).map(a=>a.place).filter((x):x is string=>!!x))];
 const places=useApiResource(resource.data?`plan-places:${ids.join(',')}`:null,signal=>Promise.all(ids.map(id=>getPlace(id,signal))));
 return resource.data?<><PlanDetail plan={resource.data} catalog={places.data||[]}/>{places.error&&<div className="wrap"><ApiStatus error={places.error} retry={places.retry}/></div>}</>:<div className="wrap page"><ApiStatus loading={resource.loading} error={resource.error} retry={resource.retry}/><Action href="/plans">مشاهده برنامه‌ها</Action></div>;
}
