'use client';
import {useStore} from '@/lib/state';
import {stories} from '@/lib/data';
import {Empty,Action} from '@/components/ui';
import {StoryDetail} from './StoryDetail';
export function StoryRoute({slug}:{slug:string}){const {data,ready}=useStore();const story=[...data.published,...stories].find(s=>s.id===slug&&s.status!=='draft');return story?<StoryDetail story={story}/>:<div className="wrap page"><Empty>{ready?<><p>این سفرنامه پیدا نشد یا منتشر نشده است.</p><Action href="/explore">بازگشت به اکسپلور</Action></>:'در حال بارگذاری…'}</Empty></div>}
