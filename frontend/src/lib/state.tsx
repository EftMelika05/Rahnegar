'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Plan, Story } from './data';
import { clearLogin } from './session';
export type Trip = {id: string; plan: Plan; done: string[]; started: string; finished?: string; memories?:Record<string,{text:string;photo?:string}>; expenses?:{id:string;title:string;amount:number;category:string;activityId?:string;day?:number;createdAt?:string}[]; packing?:string[]; packingItems?:string[]; removedPacking?:string[]; skipped?:string[]; currentDay?:number; ratings?:Record<string,number>};
export type User = {name:string; contact:string; bio:string; username?:string; email?:string; mobile?:string; id?:string; avatar?:string; joinedAt?:string};
export type Comment = {id:string; name:string; body:string; rating?:number; createdAt?:string};
type Data = {following:string[];saved:string[]; liked:string[]; drafts:Story[]; published:Story[]; custom:Plan[]; active:Trip|null; history:Trip[]; user:User|null; comments:Record<string,Comment[]>};
const initial: Data = {following:[],saved:[],liked:[],drafts:[],published:[],custom:[],active:null,history:[],user:null,comments:{}};
type Store = {data:Data; ready:boolean; update:(fn:(data:Data)=>Data)=>void; notice:(message:string)=>void; logout:()=>void};
const Context = createContext<Store | null>(null);
export const uid = () => crypto.randomUUID();
export function put<T extends {id:string}>(items:T[], item:T) { return [item,...items.filter(x=>x.id!==item.id)]; }
export function toggle(items:string[], id:string) { return items.includes(id) ? items.filter(x=>x!==id) : [...items,id]; }
export function Provider({children}:{children:ReactNode}) {
  const [data,setData] = useState(initial);
  const [ready,setReady] = useState(false);
  const [message,setMessage] = useState('');
  useEffect(()=>{
    try { setData({...initial,...JSON.parse(localStorage.getItem('gashta-v1') || '{}'),user:JSON.parse(sessionStorage.getItem('gashta-user') || 'null') ?? JSON.parse(localStorage.getItem('gashta-v1') || '{}').user ?? null}); } catch {}
    setReady(true);
  },[]);
  useEffect(()=>{
    if (!ready) return;
    try { localStorage.setItem('gashta-v1',JSON.stringify({...data,user:sessionStorage.getItem('gashta-session-only') ? null : data.user})); } catch {}
  },[data,ready]);
  useEffect(()=>{ if (!message) return; const id=setTimeout(()=>setMessage(''),3000); return ()=>clearTimeout(id); },[message]);
  function logout() {
    try { clearLogin(localStorage, sessionStorage); } catch { /* Storage may be unavailable. */ }
    setData(d => ({...d, user:null}));
    setMessage('از حساب کاربری خارج شدی.');
  }
  return <Context.Provider value={{data,ready,update:setData,notice:setMessage,logout}}>{children}<div className={message?'toast visible':'toast'} role="status">{message}</div></Context.Provider>;
}
export function useStore() { const store=useContext(Context); if(!store) throw Error('Missing store'); return store; }
