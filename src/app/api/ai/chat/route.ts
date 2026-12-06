import { NextRequest, NextResponse } from 'next/server';
import { askTripAssistant } from '@/lib/ai';
import { getTripBySlug, verifyUnlockToken } from '@/lib/storage';

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const { slug, question } = await req.json();
    if (!question || !String(question).trim()) {
      return NextResponse.json({ error: 'Question is required' }, { status: 400 });
    }

    const trip = await getTripBySlug(String(slug || ''));
    if (!trip) {
      return NextResponse.json({ error: 'Trip not found' }, { status: 404 });
    }

    const token = req.cookies.get(`rk_unlock_${trip.slug}`)?.value;
    if (!verifyUnlockToken(trip.slug, trip.passcodeHash, token)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const itinerarySummary = trip.itinerary
      .slice(0, 25)
      .map((s) => `${s.date || 'Flexible'} ${s.time || ''}: ${s.title}${s.area ? ` (${s.area})` : ''}`)
      .join('\n');

    const staySummary = trip.stays.map((s) => `${s.name} — ${s.address}`).join('; ');
    const allergySummary = trip.infoCards
      .filter((c) => c.type === 'allergy' || c.type === 'dietary')
      .map((c) => c.title)
      .join(', ');

    const reply = await askTripAssistant(String(question).trim(), {
      tripTitle: trip.title,
      destination: trip.destination,
      itinerarySummary,
      staySummary,
      allergySummary,
    });

    return NextResponse.json({ reply });
  } catch (err) {
    console.error('chat error:', err);
    return NextResponse.json({ error: 'AI chat failed' }, { status: 500 });
  }
}
