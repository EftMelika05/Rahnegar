import {notFound} from 'next/navigation';
import {places} from '@/lib/data';
import {PlaceDetail} from '@/components/places/PlaceDetail';
export default async function Page({params}:{params:Promise<{id:string}>}){const {id}=await params;const item=places.find(p=>p.id===id);if(!item)notFound();return <PlaceDetail place={item}/>}
