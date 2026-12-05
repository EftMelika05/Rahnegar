import {Suspense} from 'react';
import {Builder} from '@/components/trips/Builder';
export default function Page(){return <Suspense fallback={<div className="wrap page">در حال بارگذاری…</div>}><Builder/></Suspense>}
