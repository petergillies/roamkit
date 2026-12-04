import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { getTripBySlug, toPublicTrip, verifyUnlockToken } from '@/lib/storage';
import TripAppShell from '@/components/trip/TripAppShell';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const trip = await getTripBySlug(slug);
  return {
    title: trip ? `${trip.title} — PocketTrip` : 'Trip — PocketTrip',
    description: trip
      ? `${trip.destination.city}, ${trip.destination.country} bespoke pocket travel companion.`
      : 'Bespoke pocket travel companion.',
    manifest: `/t/${slug}/manifest.webmanifest`,
  };
}

export default async function TripPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const trip = await getTripBySlug(slug);

  if (!trip) {
    return <TripAppShell slug={slug} initialTrip={null} initialLocked={false} />;
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(`pt_unlock_${trip.slug}`)?.value;
  const isUnlocked = verifyUnlockToken(trip.slug, trip.passcodeHash, token);

  if (!isUnlocked) {
    return (
      <TripAppShell
        slug={trip.slug}
        initialTrip={null}
        initialLocked={true}
        lockedPreview={{
          slug: trip.slug,
          title: trip.title,
          subtitle: trip.subtitle,
          theme: trip.theme,
          defaultMode: trip.defaultMode,
          city: trip.destination.city,
          country: trip.destination.country,
        }}
      />
    );
  }

  return (
    <TripAppShell
      slug={trip.slug}
      initialTrip={toPublicTrip(trip)}
      initialLocked={false}
    />
  );
}
