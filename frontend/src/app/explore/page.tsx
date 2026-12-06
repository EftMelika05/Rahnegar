import {Suspense} from 'react';
import {Explore} from '@/components/travelogues/Explore';
export default function Page(){return <Suspense fallback={<div className="wrap page">در حال بارگذاری…</div>}><Explore/></Suspense>}
