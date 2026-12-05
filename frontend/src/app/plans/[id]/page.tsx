import {PlanRoute} from '@/components/plans/PlanRoute';
export default async function Page({params}:{params:Promise<{id:string}>}){const {id}=await params;return <PlanRoute slug={id}/>}
