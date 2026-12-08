import { apiGet } from "@/lib/api-client";
import { places as samplePlaces } from "@/lib/data";

type BasePlace = (typeof samplePlaces)[number];

export type PlaceWithApiData = BasePlace & {
  images?: string[];
  insideCity?: boolean | null;
};

export type ApiPlaceImage = {
  image_id: number;
  image_url: string;
  alt_text?: string | null;
  sort_order?: number;
  is_cover?: boolean;
};

export type ApiAmenity = {
  amenity_id: number;
  name: string;
  description?: string | null;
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
  images?: ApiPlaceImage[];
  amenities?: ApiAmenity[];
};

export type ApiPlacesResponse = {
  places: ApiPlaceRow[];
};

export type ApiProvincesResponse = {
  provinces: { province_id: number; name: string }[];
};

export type ApiCategoriesResponse = {
  categories: { category_id: number; name: string }[];
};

export type ApiPlaceDetailResponse = {
  place: ApiPlaceRow & {
    images: ApiPlaceImage[];
    amenities: ApiAmenity[];
    themes?: { theme_id: number; title: string }[];
    reviews?: {
      review_id: number;
      rating: number;
      review_text: string;
      created_at: string;
      user_id: number;
      username: string;
      full_name: string;
      profile_image_url: string | null;
    }[];
  };
};

function toFinancialLevel(value: string | null): string {
  if (!value) return "ثبت نشده";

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

export function mapApiPlace(row: ApiPlaceRow): PlaceWithApiData {
  const latitude = row.latitude === null ? null : Number(row.latitude);
  const longitude = row.longitude === null ? null : Number(row.longitude);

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

  return {
    id: row.slug || String(row.place_id),
    title: row.name,
    city: row.city_name,
    region: row.province_name,
    kind: row.category_name,
    image: coverImage,
    rating: row.average_rating === null ? 0 : Number(row.average_rating),
    lat: latitude !== null && Number.isFinite(latitude) ? latitude : 0,
    lon: longitude !== null && Number.isFinite(longitude) ? longitude : 0,
    address: row.address || `${row.city_name}، ${row.province_name}`,
    description: row.description || "",
    features: facilities.map((facility) => facility.name),
    facilities,
    financialLevel: toFinancialLevel(row.budget_level),
    outsideCity: row.inside_city === false,
    insideCity: row.inside_city,
    approximateLocation:
      latitude === null ||
      longitude === null ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude),
    images,
  } as unknown as PlaceWithApiData;
}

export async function getApiPlaces() {
  const response = await apiGet<ApiPlacesResponse>("places");
  return response.places.map(mapApiPlace);
}

export async function getApiPlaceBySlug(slug: string) {
  const response = await apiGet<ApiPlaceDetailResponse>(
    `places/by-slug/${encodeURIComponent(slug)}`
  );

  return mapApiPlace(response.place);
}
