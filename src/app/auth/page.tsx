import {Suspense} from 'react';
import {Auth} from '@/components/auth/Auth';
export default function Page(){return <Suspense fallback={<div className="wrap page">در حال بارگذاری…</div>}><Auth/></Suspense>}
