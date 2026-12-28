import {Suspense} from 'react';
import {History} from '@/components/trips/History';
export default function Page(){return <Suspense fallback={<div className="wrap page">در حال بارگذاری…</div>}><History/></Suspense>}
