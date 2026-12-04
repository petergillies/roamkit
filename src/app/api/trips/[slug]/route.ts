import { NextRequest, NextResponse } from 'next/server';
import { getTripBySlug, hashPasscode, saveTrip, toPublicTrip, verifyUnlockToken } from '@/lib/storage';
import { Trip } from '@/lib/types';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const trip = await getTripBySlug(slug);

  if (!trip) {
    return NextResponse.json({ error: 'Trip not found' }, { status: 404 });
  }

  const cookieToken = req.cookies.get(`pt_unlock_${trip.slug}`)?.value;
  const isUnlocked = verifyUnlockToken(trip.slug, trip.passcodeHash, cookieToken);

  if (!isUnlocked) {
    return NextResponse.json({
      locked: true,
      preview: {
        slug: trip.slug,
        title: trip.title,
        subtitle: trip.subtitle,
        theme: trip.theme,
        defaultMode: trip.defaultMode,
        city: trip.destination.city,
        country: trip.destination.country,
      },
    });
  }

  return NextResponse.json({
    locked: false,
    trip: toPublicTrip(trip),
  });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const trip = await getTripBySlug(slug);

  if (!trip) {
    return NextResponse.json({ error: 'Trip not found' }, { status: 404 });
  }

  const cookieToken = req.cookies.get(`pt_unlock_${trip.slug}`)?.value;
  if (!verifyUnlockToken(trip.slug, trip.passcodeHash, cookieToken)) {
    return NextResponse.json({ error: 'Passcode required' }, { status: 401 });
  }

  try {
    const patch = await req.json();

    const updated: Trip = {
      ...trip,
      title: typeof patch.title === 'string' && patch.title.trim() ? patch.title.trim() : trip.title,
      subtitle: typeof patch.subtitle === 'string' ? patch.subtitle : trip.subtitle,
      theme: ['neobrutalist', 'glass', 'postcard', 'midnight'].includes(patch.theme)
        ? patch.theme
        : trip.theme,
      defaultMode: patch.defaultMode === 'dark' || patch.defaultMode === 'light'
        ? patch.defaultMode
        : trip.defaultMode,
      startDate: typeof patch.startDate === 'string' ? patch.startDate : trip.startDate,
      endDate: typeof patch.endDate === 'string' ? patch.endDate : trip.endDate,
      homeCurrency: typeof patch.homeCurrency === 'string' ? patch.homeCurrency.toUpperCase() : trip.homeCurrency,
      travelers: Array.isArray(patch.travelers) ? patch.travelers : trip.travelers,
      enabledModules: patch.enabledModules ? { ...trip.enabledModules, ...patch.enabledModules } : trip.enabledModules,
      customMapEmbedUrl:
        patch.customMapEmbedUrl !== undefined ? String(patch.customMapEmbedUrl || '').trim() || undefined : trip.customMapEmbedUrl,
      infoCards: Array.isArray(patch.infoCards) ? patch.infoCards : trip.infoCards,
      itinerary: Array.isArray(patch.itinerary) ? patch.itinerary : trip.itinerary,
      stays: Array.isArray(patch.stays) ? patch.stays : trip.stays,
      flights: Array.isArray(patch.flights) ? patch.flights : trip.flights,
      checklist: Array.isArray(patch.checklist) ? patch.checklist : trip.checklist,
      phrases: Array.isArray(patch.phrases) ? patch.phrases : trip.phrases,
      expenses: Array.isArray(patch.expenses) ? patch.expenses : trip.expenses,
    };

    // Optional passcode update / removal
    if (patch.newPasscode !== undefined) {
      const cleaned = String(patch.newPasscode || '').trim();
      updated.passcodeHash = cleaned ? hashPasscode(cleaned) : undefined;
    }

    const saved = await saveTrip(updated);
    return NextResponse.json({ trip: toPublicTrip(saved) });
  } catch (err) {
    console.error('PATCH /api/trips/[slug] error:', err);
    return NextResponse.json({ error: 'Failed to update trip' }, { status: 500 });
  }
}
