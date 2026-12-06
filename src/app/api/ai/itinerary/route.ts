import { NextRequest, NextResponse } from 'next/server';
import { generateStarterItinerary, parseBrainDumpNotes } from '@/lib/ai';
import { getTripBySlug, saveTrip, toPublicTrip, verifyUnlockToken } from '@/lib/storage';

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const slug = String(body.slug || '');
    const mode = body.mode === 'import' ? 'import' : 'generate';
    const replace = Boolean(body.replace);

    const trip = await getTripBySlug(slug);
    if (!trip) {
      return NextResponse.json({ error: 'Trip not found' }, { status: 404 });
    }

    const token = req.cookies.get(`rk_unlock_${trip.slug}`)?.value;
    if (!verifyUnlockToken(trip.slug, trip.passcodeHash, token)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let generatedStops = [];
    let briefCard = undefined;
    let usedAi = true;
    let aiWarning: string | undefined;

    if (mode === 'import') {
      const notes = String(body.notes || '').trim();
      if (!notes) {
        return NextResponse.json({ error: 'Please paste some notes or places to import.' }, { status: 400 });
      }
      generatedStops = await parseBrainDumpNotes(notes, trip.destination, trip.startDate);
    } else {
      const vibes: string[] = Array.isArray(body.vibes) ? body.vibes.map(String) : [];
      const pace = ['relaxed', 'balanced', 'packed'].includes(body.pace) ? body.pace : 'balanced';
      const notes = String(body.notes || '');
      const allergies = trip.infoCards
        .filter((c) => c.type === 'allergy' || c.type === 'dietary')
        .map((c) => c.title);

      const res = await generateStarterItinerary({
        destination: trip.destination,
        startDate: trip.startDate,
        endDate: trip.endDate,
        travelerCount: trip.travelers.length,
        vibes,
        pace,
        stayName: trip.stays[0]?.name,
        stayAddress: trip.stays[0]?.address,
        allergies,
        notes,
      });
      generatedStops = res.stops;
      briefCard = res.tripBriefCard;
      usedAi = res.usedAi;
      aiWarning = res.error;
    }

    const nextItinerary = replace
      ? generatedStops
      : [...trip.itinerary, ...generatedStops];

    const nextCards = briefCard
      ? [...trip.infoCards.filter((c) => !c.id.startsWith('card-brief-')), briefCard]
      : trip.infoCards;

    const saved = await saveTrip({
      ...trip,
      itinerary: nextItinerary,
      infoCards: nextCards,
    });

    return NextResponse.json({
      trip: toPublicTrip(saved),
      addedCount: generatedStops.length,
      usedAi,
      warning: !usedAi ? aiWarning : undefined,
    });
  } catch (err) {
    console.error('POST /api/ai/itinerary error:', err);
    return NextResponse.json({ error: 'Failed to generate itinerary' }, { status: 500 });
  }
}
