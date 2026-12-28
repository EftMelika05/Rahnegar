import { apiRequest } from './api-client';
import type { Place } from './data';

// Contract taken from backend/places/views.py and urls.py in main.
export type ApiProvince = {province_id:number; name:string};
export type ApiCity = {city_id:number; name:string; province_id:number; province_name:string; is_provincial_capital:boolean};
export type ApiCategory = {category_id:number; name:string};
export type ApiPlace = {
  place_id:number; slug:string|null; name:string; description:string|null;
  inside_city:boolean|null; budget_level:string|null; latitude:number|string|null; longitude:number|string|null;
  address:string|null; city_id:number; city_name:string; province_id:number; province_name:string;
  category_id:number; category_name:string; cover_image?:string|null; average_rating:number|string|null; review_count:number;
  images?:{image_id:number;image_url:string;alt_text:string|null;sort_order:number;is_cover:boolean}[];
  amenities?:{amenity_id:number;name:string;description:string|null}[];
  themes?:{theme_id:number;title:string}[];
  reviews?:{review_id:number;rating:number;review_text:string;created_at:string;username:string;full_name:string|null}[];
};
export type PlaceFilters = {search?:string; province_id?:number; city_id?:number; category_id?:number; budget_level?:string; inside_city?:boolean};
const numberOrNull=(value:unknown)=>value===null||value===undefined||value===''||!Number.isFinite(Number(value))?null:Number(value);
export const budgetLabels:Record<string,string>={economical:'اقتصادی',normal:'معمولی',luxury:'لوکس'};
export function mapApiPlace(row:ApiPlace):Place {
  if (!Number.isSafeInteger(Number(row.place_id)) || Number(row.place_id)<=0 || typeof row.name!=='string') throw Error('ساختار اطلاعات مکان معتبر نیست.');
  const lat=numberOrNull(row.latitude),lon=numberOrNull(row.longitude);
  const images=(row.images||[]).map(x=>x.image_url).filter(Boolean);
  const facilities=(row.amenities||[]).map(x=>({name:x.name,description:x.description||undefined}));
  // The numeric database ID is the canonical identity across routes and planning.
  return {id:String(row.place_id),slug:row.slug||undefined,title:row.name,city:row.city_name,cityId:Number(row.city_id),region:row.province_name,provinceId:Number(row.province_id),kind:row.category_name,categoryId:Number(row.category_id),image:row.cover_image||row.images?.find(x=>x.is_cover)?.image_url||images[0]||'catalog-culture',rating:numberOrNull(row.average_rating)??0,lat:lat??0,lon:lon??0,address:row.address||'',description:row.description||'',features:facilities.map(x=>x.name),facilities,financialLevel:row.budget_level?(budgetLabels[row.budget_level]||row.budget_level):'بدون سطح مالی',outsideCity:row.inside_city===false,approximateLocation:lat===null||lon===null,images,reviewCount:Number(row.review_count)||0,themes:(row.themes||[]).map(x=>x.title),reviews:(row.reviews||[]).map(x=>({id:String(x.review_id),name:x.full_name||x.username||'کاربر ره‌نگار',body:x.review_text||'',rating:Number(x.rating),createdAt:x.created_at}))};
}
function array<T>(data:unknown,key:string):T[]{const value=data&&typeof data==='object'?(data as Record<string,unknown>)[key]:null;if(!Array.isArray(value))throw Error('ساختار پاسخ سرور معتبر نیست.');return value as T[];}
export async function getProvinces(signal?:AbortSignal){return array<ApiProvince>(await apiRequest('provinces',{signal}),'provinces');}
export async function getCities(provinceId?:number,signal?:AbortSignal){return array<ApiCity>(await apiRequest('cities',{params:{province_id:provinceId},signal}),'cities');}
export async function getCategories(signal?:AbortSignal){return array<ApiCategory>(await apiRequest('categories',{signal}),'categories');}
export async function getPlaces(filters:PlaceFilters={},signal?:AbortSignal){return array<ApiPlace>(await apiRequest('places',{params:filters,signal}),'places').map(mapApiPlace);}
export async function getPlace(id:string,signal?:AbortSignal){if(!/^\d+$/.test(id))throw Error('شناسه مکان معتبر نیست.');const result=await apiRequest<{place:ApiPlace}>(`places/${id}`,{signal});if(!result?.place)throw Error('اطلاعات مکان دریافت نشد.');return mapApiPlace(result.place);}
