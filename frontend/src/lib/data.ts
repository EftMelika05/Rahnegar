export const brand = 'ره‌نگار';
export const fa = (n: number) => n.toLocaleString('fa-IR');
export type Activity = { id: string; executionItemId?:string; title: string; day: number; time: string; endTime?: string; duration: string; place?: string; distance?:number; kind?:string; travelMinutes?:number; routeSource?:string; fullDay?:boolean };
export type Plan = { isOwner?:boolean; visibility?:string; id: string; serverId?:number; title: string; city: string; days: number; budget: string; type: string; image: string; description: string; activities: Activity[]; start?:string; end?:string; transport?:string; outside?:boolean; themes?:string[]; dayThemes?:string[][]; author?:string; wanted?:string[]; warnings?:string[]; missingWanted?:{id:string;title:string}[]; savedId?:string };
export type Story = { id: string; title: string; city: string; author: string; image: string; body: string; photos?: string[]; likes: number; summary?:string; status?:'draft'|'published'; createdAt?:string; publishedAt?:string; place?: string; trip?: string; journal?: {day:number; title:string; text:string; photo?:string|null; placeId?:string|null; placeName?:string|null}[]; plan?:Plan; authorUsername?:string; cityId?:number|null; startDate?:string|null; endDate?:string|null; placeName?:string|null; planId?:string|null; liked?:boolean; isOwner?:boolean };
export type PlaceFacility = {name:string; description?:string};
export type PlaceReview = {id:string; name:string; body:string; rating:number; createdAt:string};
export type Place = {id:string; slug?:string; title:string; city:string; cityId?:number; region:string; provinceId?:number; kind:string; categoryId?:number; image:string; rating:number; lat:number; lon:number; address:string; description:string; features:string[]; facilities:PlaceFacility[]; financialLevel:string; outsideCity:boolean; approximateLocation:boolean; images?:string[]; reviews?:PlaceReview[]; reviewCount?:number; themes?:string[]};
// Compatibility exports for legacy screens awaiting their API adapters. No sample records.
// New screens must use places-api/plans-api (never populate these arrays).
export const places:Place[] = [];
export const plans:Plan[] = [];
export const stories:Story[] = [];
