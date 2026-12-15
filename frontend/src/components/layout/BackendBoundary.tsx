'use client';
import type {ReactNode} from 'react';
import {usePathname} from 'next/navigation';
import Link from 'next/link';
import {ApiStatus} from '../ui/ApiStatus';
// Remove each entry only after that screen uses its real read/write API.
export function BackendBoundary({children}:{children:ReactNode}){
 const pathname=usePathname();
 const unavailable:[RegExp,string][]=[
  [/^\/(profile|people|users)(\/|$)/,'اطلاعات پروفایل'],
  [/^\/(active-trip|history)(\/|$)/,'مدیریت و اجرای سفر'],
  [/^\/panel(?:$|\/(?!plancards\/new\/?$))/,'پنل کاربری'],
  [/^\/travelogues(\/|$)/,'سفرنامه‌ها'],
 ];
 const item=unavailable.find(([pattern])=>pattern.test(pathname));
 if(!item)return <>{children}</>;
 return <div className="wrap page"><h1>{item[1]}</h1><ApiStatus empty="این بخش منتظر اتصال API بک‌اند است؛ اطلاعات آزمایشی جایگزین نمی‌شود."/><Link href="/builder" className="button secondary">ساخت برنامه سفر</Link></div>;
}
