import { notFound } from 'next/navigation';
import { places as samplePlaces } from '@/lib/data';
import { getApiPlaceBySlug } from '@/lib/places-api';
import { PlaceDetail } from '@/components/places/PlaceDetail';

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let place: Awaited<ReturnType<typeof getApiPlaceBySlug>> | null = null;

  try {
    place = await getApiPlaceBySlug(id);
  } catch {
    // A sample place can still be opened when it is not stored in the database.
  }

  place ||= samplePlaces.find((item) => item.id === id) || null;

  if (!place) notFound();

  return <PlaceDetail place={place} />;
}
