'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Plan, Story } from './data';
export type Trip = {id: string; plan: Plan; done: string[]; started: string; finished?: string; memories?:Record<string,{text:string;photo?:string}>; expenses?:{id:string;title:string;amount:number;category:string;activityId?:string;day?:number;createdAt?:string}[]; packing?:string[]; packingItems?:string[]; removedPacking?:string[]; skipped?:string[]; currentDay?:number; ratings?:Record<string,number>};
export type User = {name:string; contact:string; bio:string; username?:string; email?:string; mobile?:string; id?:string; avatar?:string; joinedAt?:string};
export type Comment = {id:string; name:string; body:string; rating?:number; createdAt?:string};
export type Data = {following:string[];saved:string[]; liked:string[]; drafts:Story[]; published:Story[]; custom:Plan[]; active:Trip|null; history:Trip[]; user:User|null; comments:Record<string,Comment[]>};
const initial: Data = {following:[],saved:[],liked:[],drafts:[],published:[],custom:[],active:null,history:[],user:null,comments:{}};
// Server responses may hydrate this read model; legacy local mutations are blocked.
type Store = {data:Data; ready:boolean; acceptServerData:(fn:(data:Data)=>Data)=>void; update:(fn:(data:Data)=>Data)=>void; notice:(message:string)=>void; logout:()=>boolean; setServerUser:(user:User|null)=>void; pendingPlan:Plan|null; setPendingPlan:(plan:Plan|null)=>void};
const Context = createContext<Store | null>(null);
export const uid = () => crypto.randomUUID();
export function put<T extends {id:string}>(items:T[], item:T) { return [item,...items.filter(x=>x.id!==item.id)]; }
export function toggle(items:string[], id:string) { return items.includes(id) ? items.filter(x=>x!==id) : [...items,id]; }
export function Provider({children}:{children:ReactNode}) {
  const [data,setData] = useState(initial);
  const [pendingPlan,setPendingPlan]=useState<Plan|null>(null);
  const [message,setMessage] = useState('');
  useEffect(()=>{ if (!message) return; const id=setTimeout(()=>setMessage(''),3000); return ()=>clearTimeout(id); },[message]);
  // The account endpoints for session restore/logout are not published in main yet.
  const unavailable=()=>setMessage('این عملیات هنوز به سرویس سرور متصل نشده است.');
  function logout(){unavailable();return false;}
  function setServerUser(user:User|null){setData({...initial,user});}
  return <Context.Provider value={{data,ready:true,update:unavailable,acceptServerData:setData,notice:setMessage,logout,setServerUser,pendingPlan,setPendingPlan}}>{children}<div className={message?'toast visible':'toast'} role="status">{message}</div></Context.Provider>;
}

// Components consume the typed, in-memory read model through the provider.
export function useStore(): Store {
  const store = useContext(Context);
  if (!store) throw new Error('useStore must be used within Provider');
  return store;
}
