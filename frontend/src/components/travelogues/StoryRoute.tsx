'use client';
import {useStore} from '@/lib/state';
import {stories} from '@/lib/data';
import {Empty} from '@/components/ui';
import {StoryDetail} from './StoryDetail';
export function StoryRoute({slug}:{slug:string}){const {data,ready}=useStore();const story=[...data.published,...stories].find(s=>s.id===slug);return story?<StoryDetail story={story}/>:<div className="wrap page"><Empty>{ready?'این سفرنامه پیدا نشد.':'در حال بارگذاری…'}</Empty></div>}
