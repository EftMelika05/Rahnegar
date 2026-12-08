import { apiGet } from "@/lib/api-client";
import { places as samplePlaces } from "@/lib/data";

type BasePlace = (typeof samplePlaces)[number];

export type ApiProvince = {
  province_id: number;
  name: string;
};

export type ApiCity = {
  city_id: number;
  name: string;
  province_id: number;
  province_name: string;
  is_provincial_capital: boolean;
};

export type ApiCategory = {
  category_id: number;
  name: string;
};

export type ApiPlaceImage = {
  image_id: number;
  image_url: string;
  alt_text: string | null;
  sort_order: number;
  is_cover: boolean;
};

export type ApiAmenity = {
  amenity_id: number;
  name: string;
  description: string | null;
};

export type ApiTheme = {
  theme_id: number;
  title: string;
};

export type ApiReview = {
  review_id: number;
  rating: number;
  review_text: string;
  created_at: string;
  user_id: number | null;
  username: string;
  full_name: string;
  profile_image_url: string | null;
};

export type PlaceReview = {
  id: string;
  name: string;
  body: string;
  rating: number;
  createdAt: string;
};

export type ApiPlaceRow = {
  place_id: number;
  slug: string | null;
  name: string;
  description: string | null;
  inside_city: boolean | null;
  budget_level: string | null;
  latitude: number | string | null;
  longitude: number | string | null;
  address: string | null;
  city_id: number;
  city_name: string;
  province_id: number;
  province_name: string;
  category_id: number;
  category_name: string;
  cover_image?: string | null;
  average_rating: number | string | null;
  review_count: number;
  rating_count?: number;
  images?: ApiPlaceImage[];
  amenities?: ApiAmenity[];
  themes?: ApiTheme[];
  reviews?: ApiReview[];
};

export type ApiPlacesResponse = {
  places: ApiPlaceRow[];
};

export type ApiProvincesResponse = {
  provinces: ApiProvince[];
};

export type ApiCitiesResponse = {
  cities: ApiCity[];
};

export type ApiCategoriesResponse = {
  categories: ApiCategory[];
};

export type ApiPlaceDetailResponse = {
  place: ApiPlaceRow & {
    images: ApiPlaceImage[];
    amenities: ApiAmenity[];
    themes: ApiTheme[];
    reviews: ApiReview[];
  };
};

export type PlaceWithApiData = BasePlace & {
  images?: string[];
  insideCity?: boolean | null;
  themes?: string[];
  reviews?: PlaceReview[];
  reviewCount?: number;
  ratingCount?: number;
};

export type PlaceListParams = {
  search?: string;
  city_id?: number;
  province_id?: number;
  category_id?: number;
  budget_level?: "economical" | "normal" | "luxury";
  inside_city?: boolean;
  sort_by?: "newest" | "rating";
};

function toFinancialLevel(value: string | null): string {
  if (!value) return "بدون سطح هزینه";

  const normalized = value.trim().toLowerCase()
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک");

  if (["اقتصادی", "economic", "economical", "low", "کم"].includes(normalized)) {
    return "اقتصادی";
  }

  if (["معمولی", "متوسط", "normal", "medium"].includes(normalized)) {
    return "معمولی";
  }

  if (["لوکس", "luxury", "high"].includes(normalized)) {
    return "لوکس";
  }

  return value;
}

function finiteNumber(value: number | string | null): number | null {
  if (value === null || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function mapApiPlace(row: ApiPlaceRow): PlaceWithApiData {
  const latitude = finiteNumber(row.latitude);
  const longitude = finiteNumber(row.longitude);

  const images = (row.images || [])
    .map((image) => image.image_url)
    .filter((image): image is string => Boolean(image));

  const facilities = (row.amenities || []).map((amenity) => ({
    name: amenity.name,
    description: amenity.description || undefined,
  }));

  const coverImage =
    row.cover_image ||
    row.images?.find((image) => image.is_cover)?.image_url ||
    images[0] ||
    "catalog-culture";

  const reviews = (row.reviews || []).map((review) => ({
    id: String(review.review_id),
    name: review.full_name || review.username || "کاربر ره‌نگار",
    body: review.review_text,
    rating: Number(review.rating),
    createdAt: review.created_at,
  }));

  return {
    id: row.slug || String(row.place_id),
    title: row.name,
    city: row.city_name,
    region: row.province_name,
    kind: row.category_name,
    image: coverImage,
    rating: finiteNumber(row.average_rating) ?? 0,
    lat: latitude ?? 0,
    lon: longitude ?? 0,
    address: row.address || `${row.city_name}، ${row.province_name}`,
    description: row.description || "",
    features: facilities.map((facility) => facility.name),
    facilities,
    financialLevel: toFinancialLevel(row.budget_level),
    outsideCity: row.inside_city === false,
    insideCity: row.inside_city,
    approximateLocation: latitude === null || longitude === null,
    images,
    themes: (row.themes || []).map((theme) => theme.title),
    reviews,
    reviewCount: Number(row.review_count || 0),
    ratingCount: Number(row.rating_count || 0),
  } as PlaceWithApiData;
}

export async function getApiPlaces(params: PlaceListParams = {}) {
  const requestParams: Record<string, string | number | boolean | undefined> = {
    search: params.search,
    city_id: params.city_id,
    province_id: params.province_id,
    category_id: params.category_id,
    budget_level: params.budget_level,
    inside_city: params.inside_city,
    sort_by: params.sort_by,
  };

  const response = await apiGet<ApiPlacesResponse>("places", requestParams);
  return response.places.map(mapApiPlace);
}

export async function getApiPlaceBySlug(slug: string) {
  const response = await apiGet<ApiPlaceDetailResponse>(
    `places/by-slug/${encodeURIComponent(slug)}`
  );

  return mapApiPlace(response.place);
}
