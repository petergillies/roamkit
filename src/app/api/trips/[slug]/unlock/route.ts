import { NextRequest, NextResponse } from 'next/server';
import { getTripBySlug, signUnlockToken, toPublicTrip, verifyPasscode } from '@/lib/storage';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const trip = await getTripBySlug(slug);

  if (!trip) {
    return NextResponse.json({ error: 'Trip not found' }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));
  const passcode = String(body.passcode || '');

  if (!verifyPasscode(passcode, trip.passcodeHash)) {
    return NextResponse.json({ error: 'Incorrect passcode' }, { status: 401 });
  }

  const res = NextResponse.json({
    unlocked: true,
    trip: toPublicTrip(trip),
  });

  if (trip.passcodeHash) {
    res.cookies.set(`pt_unlock_${trip.slug}`, signUnlockToken(trip.slug, trip.passcodeHash), {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });
  }

  return res;
}
