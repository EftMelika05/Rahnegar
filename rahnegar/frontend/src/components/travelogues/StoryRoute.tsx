'use client';
import {Action,Empty} from '@/components/ui';
import {ApiStatus} from '@/components/ui/ApiStatus';
import {getStory} from '@/lib/travelogues-api';
import {useApiResource} from '@/lib/use-api-resource';
import {useStore} from '@/lib/state';
import {StoryDetail} from './StoryDetail';
export function StoryRoute({slug}:{slug:string}){
  const {data,ready}=useStore();
  const story=useApiResource(ready?`story:${slug}:${data.user?.id||''}`:null,signal=>getStory(slug,signal));
  if(story.data)return <StoryDetail key={story.data.id} story={story.data}/>;
  return <div className="wrap page">{story.error
    ?<Empty><p>این سفرنامه پیدا نشد؛ حذف شده، خصوصی است یا ارتباط با سرور برقرار نشده.</p><button className="button secondary" onClick={story.retry}>تلاش دوباره</button> <Action href="/explore">بازگشت به اکسپلور</Action></Empty>
    :<ApiStatus loading/>}</div>;
}
