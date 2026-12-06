import { NextRequest, NextResponse } from 'next/server';
import { generateAllergyCard, generateTaxiCard } from '@/lib/ai';
import { getTripBySlug, verifyUnlockToken } from '@/lib/storage';

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const { slug, type, label, detail } = await req.json();
    const trip = await getTripBySlug(String(slug || ''));
    if (!trip) {
      return NextResponse.json({ error: 'Trip not found' }, { status: 404 });
    }

    const token = req.cookies.get(`rk_unlock_${trip.slug}`)?.value;
    if (!verifyUnlockToken(trip.slug, trip.passcodeHash, token)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (type === 'taxi') {
      const card = await generateTaxiCard(String(label || 'Destination'), String(detail || ''), trip.destination);
      return NextResponse.json({ card });
    }

    const card = await generateAllergyCard(String(label || detail || 'Food Allergy'), trip.destination);
    return NextResponse.json({ card });
  } catch (err) {
    console.error('card generation error:', err);
    return NextResponse.json({ error: 'Card generation failed' }, { status: 500 });
  }
}
