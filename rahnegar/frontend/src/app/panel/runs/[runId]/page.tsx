import {TripRecap} from '@/components/trips/TripRecap';
export default async function Page({params}:{params:Promise<{runId:string}>}){const {runId}=await params;return <TripRecap runId={runId}/>;}
