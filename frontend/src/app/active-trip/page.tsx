import {Suspense} from 'react';
import {Active} from '@/components/trips/Active';
export default function Page(){return <Suspense fallback={<div className="wrap page">در حال بارگذاری…</div>}><Active/></Suspense>}
