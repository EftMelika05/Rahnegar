import {Suspense} from 'react';
import {Profile} from '@/components/trips/Profile';
export default function Page(){return <Suspense fallback={<div className="wrap page">در حال بارگذاری…</div>}><Profile/></Suspense>}
