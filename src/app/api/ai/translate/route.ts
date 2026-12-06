import { NextRequest, NextResponse } from 'next/server';
import { translateToLocal } from '@/lib/ai';
import { getTripBySlug, verifyUnlockToken } from '@/lib/storage';

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const { slug, text } = await req.json();
    if (!text || !String(text).trim()) {
      return NextResponse.json({ error: 'Text is required' }, { status: 400 });
    }

    const trip = await getTripBySlug(String(slug || ''));
    if (!trip) {
      return NextResponse.json({ error: 'Trip not found' }, { status: 404 });
    }

    const token = req.cookies.get(`rk_unlock_${trip.slug}`)?.value;
    if (!verifyUnlockToken(trip.slug, trip.passcodeHash, token)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const result = await translateToLocal(String(text).trim(), trip.destination);
    return NextResponse.json(result);
  } catch (err) {
    console.error('translate error:', err);
    return NextResponse.json({ error: 'Translation failed' }, { status: 500 });
  }
}
