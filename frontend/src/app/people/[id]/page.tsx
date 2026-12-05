import {PublicProfile} from '@/components/people/PublicProfile';
export default async function Page({params}:{params:Promise<{id:string}>}){const {id}=await params;return <PublicProfile name={id}/>}
