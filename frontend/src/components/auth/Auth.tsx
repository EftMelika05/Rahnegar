'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { places, type Story } from '@/lib/data';
import { put, uid, useStore, type User } from '@/lib/state';
import { Action, Empty, Heading, Icon, Options, Picture } from '@/components/ui';

export function Auth() {
  const router=useRouter(),params=useSearchParams(),{update,notice}=useStore(),[mode,M]=useState(params.get('mode')==='register'?'ثبت‌نام':'ورود'),[show,S]=useState(false),[error,E]=useState('');
  function submit(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();
    const values=new FormData(e.currentTarget), contact=String(values.get('contact')).trim().replace(/[۰-۹]/g,c=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c)));
    if(!/^(?:[^\s@]+@[^\s@]+\.[^\s@]+|(?:\+98|0)9\d{9})$/.test(contact)){E('ایمیل یا شماره موبایل معتبر وارد کن.');return;}
    const name=String(values.get('name')||'').trim();
    if(mode==='ثبت‌نام'&&!name){E('نام را وارد کن.');return;}
    const user:User={name:name||'مسافر ره‌نگار',contact,bio:'',id:uid(),joinedAt:new Date().toISOString()};
    sessionStorage.removeItem('gashta-user');
    sessionStorage.removeItem('gashta-session-only');
    if(!values.has('remember')){
      sessionStorage.setItem('gashta-user',JSON.stringify(user));
      sessionStorage.setItem('gashta-session-only','1');
    }
    update(d=>({...d,user}));notice(mode==='ورود'?'وارد نسخهٔ نمایشی شدی.':'پروفایل نمایشی ساخته شد.');router.push('/profile');
  }
  return <div className="wrap page auth"><div className="auth-image"><Picture image="hero"/><div><div className="eyebrow"><i/> ره‌نگار</div><h1>سفر بعدی‌ات<br/>از اینجا شروع می‌شود.</h1><p>مسیرهای دلخواه و خاطره‌های سفرت را یک‌جا نگه دار.</p></div></div><section className="panel auth-form"><div className="segmented">{['ورود','ثبت‌نام'].map(m=><button key={m} type="button" aria-pressed={mode===m} onClick={()=>{M(m);E('');}}>{m}</button>)}</div><h2>{mode==='ورود'?'خوش برگشتی':'حساب ره‌نگار بساز'}</h2><p className="muted">حساب نمایشی در همین مرورگر فعال می‌شود.</p><form className="stack" onSubmit={submit}>{mode==='ثبت‌نام'&&<label>نام<input name="name" placeholder="نام شما" autoComplete="name" required/></label>}<label>ایمیل یا شماره موبایل<input name="contact" autoComplete="username" required dir="ltr" placeholder="name@example.com"/></label><label>رمز عبور<input name="password" type={show?'text':'password'} autoComplete={mode==='ورود'?'current-password':'new-password'} minLength={6} required dir="ltr"/></label><div className="row spread"><label className="check"><input name="remember" type="checkbox" defaultChecked/> مرا به خاطر بسپار</label><button type="button" className="text-button" onClick={()=>S(!show)}>{show?'پنهان‌کردن رمز':'نمایش رمز'}</button></div>{error&&<p role="alert" className="error">{error}</p>}<button className="button">{mode} <Icon name="arrow"/></button></form><Action href="/" secondary>بازگشت به خانه</Action></section></div>;
}
