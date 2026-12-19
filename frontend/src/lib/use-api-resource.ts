'use client';
import {useEffect,useRef,useState} from 'react';
import {ApiError} from './api-client';
export function apiErrorMessage(error:unknown){
  if(error instanceof ApiError){if(error.status===404||error.status===501)return 'این سرویس یا اطلاعات درخواستی هنوز در سرور در دسترس نیست.';if(error.status===401||error.status===403)return error.message||'برای ادامه وارد حساب شو.';return error.message;}
  if(error instanceof TypeError)return 'ارتباط با سرور برقرار نشد. اتصال بک‌اند را بررسی کن.';
  return error instanceof Error?error.message:'دریافت اطلاعات ناموفق بود.';
}
type Result<T>={key:string;attempt:number;status:'loading'|'success'|'error';data:T|null;error:string};
// key must include every input that changes the request. Stale responses never replace current data.
export function useApiResource<T>(key:string|null,load:(signal:AbortSignal)=>Promise<T>){
  const [attempt,retry]=useState(0),[result,setResult]=useState<Result<T>|null>(null);
  const loader=useRef(load);loader.current=load;
  useEffect(()=>{
    if(key===null)return;
    const controller=new AbortController();let alive=true;
    setResult({key,attempt,status:'loading',data:null,error:''});
    const timeout=setTimeout(()=>{if(alive){alive=false;controller.abort();setResult({key,attempt,status:'error',data:null,error:'زمان دریافت اطلاعات طولانی شد. دوباره تلاش کن.'});}},20000);
    const loadNow=loader.current;
    Promise.resolve().then(()=>loadNow(controller.signal)).then(data=>{if(alive)setResult({key,attempt,status:'success',data,error:''});}).catch(error=>{if(alive&&!controller.signal.aborted)setResult({key,attempt,status:'error',data:null,error:apiErrorMessage(error)});}).finally(()=>clearTimeout(timeout));
    return ()=>{alive=false;clearTimeout(timeout);controller.abort();};
  },[key,attempt]);
  const current=result?.key===key&&result.attempt===attempt?result:null;
  return {data:current?.data??null,error:current?.error||'',loading:key!==null&&(!current||current.status==='loading'),retry:()=>retry(v=>v+1)};
}
