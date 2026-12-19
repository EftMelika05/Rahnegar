'use client';
import Link from 'next/link';
import {getPlace} from '@/lib/places-api';
import {useApiResource} from '@/lib/use-api-resource';
import {ApiStatus} from '@/components/ui/ApiStatus';
import {PlaceDetail} from './PlaceDetail';
export function PlaceDetailRoute({id}:{id:string}){
 const place=useApiResource(`place:${id}`,signal=>getPlace(id,signal));
 if(place.data)return <PlaceDetail key={id} place={place.data}/>;
 return <div className="wrap page"><Link href="/places" className="button secondary">بازگشت به مکان‌ها</Link><ApiStatus loading={place.loading} error={place.error} retry={place.retry}/></div>;
}
