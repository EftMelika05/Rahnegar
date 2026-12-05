import {Suspense} from 'react';
import {Editor} from '@/components/travelogues/Editor';
export default function Page(){return <Suspense fallback={<div className="wrap page">در حال بارگذاری…</div>}><Editor/></Suspense>}
