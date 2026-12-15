'use client';
import {Database,RefreshCw,WifiOff,LoaderCircle} from 'lucide-react';
export function ApiStatus({loading=false,error='',empty='',retry}:{loading?:boolean;error?:string;empty?:string;retry?:()=>void}){
 if(!loading&&!error&&!empty)return null;
 const Icon=loading?LoaderCircle:error?WifiOff:Database;
 return <div className="panel" role={error?'alert':'status'} style={{display:'grid',gap:12,justifyItems:'center',textAlign:'center',padding:'1.4rem',marginBlock:'1rem'}}><Icon size={28} aria-hidden="true"/><p>{loading?'در حال دریافت اطلاعات از سرور…':error||empty}</p>{error&&retry&&<button type="button" className="button secondary" onClick={retry}><RefreshCw size={17}/> تلاش دوباره</button>}</div>;
}
