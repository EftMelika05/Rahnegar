import {Suspense} from 'react';
import {PlaceList} from '@/components/places/PlaceList';
export default function Page(){return <Suspense fallback={<div className="wrap page">در حال بارگذاری…</div>}><PlaceList/></Suspense>}
