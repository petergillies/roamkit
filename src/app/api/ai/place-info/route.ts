import { NextRequest, NextResponse } from 'next/server';
import { getPlaceKnowledge } from '@/lib/ai';
import { getTripBySlug, saveTrip, verifyUnlockToken } from '@/lib/storage';

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const { slug, stopId, title, area } = await req.json();
    const trip = await getTripBySlug(String(slug || ''));
    if (!trip) {
      return NextResponse.json({ error: 'Trip not found' }, { status: 404 });
    }

    const token = req.cookies.get(`rk_unlock_${trip.slug}`)?.value;
    if (!verifyUnlockToken(trip.slug, trip.passcodeHash, token)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check cached blurb on the stop first so the whole group shares 1 lookup
    const existingStop = trip.itinerary.find((s) => s.id === stopId);
    if (existingStop?.cachedAiBlurb) {
      return NextResponse.json({ content: existingStop.cachedAiBlurb, cached: true });
    }

    const content = await getPlaceKnowledge(
      String(title || existingStop?.title || ''),
      area || existingStop?.area,
      trip.destination
    );

    if (existingStop && process.env.GEMINI_API_KEY) {
      existingStop.cachedAiBlurb = content;
      await saveTrip(trip).catch(() => {});
    }

    return NextResponse.json({ content, cached: false });
  } catch (err) {
    console.error('place-info error:', err);
    return NextResponse.json({ error: 'Failed to retrieve place info' }, { status: 500 });
  }
}
