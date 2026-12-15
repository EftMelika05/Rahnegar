import {PlaceDetailRoute} from '@/components/places/PlaceDetailRoute';
export default async function Page({params}:{params:Promise<{id:string}>}){const {id}=await params;return <PlaceDetailRoute id={id}/>;}
