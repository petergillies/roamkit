import { NextRequest, NextResponse } from 'next/server';
import { resolveTripSlugByCode } from '@/lib/storage';

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code')?.trim() || '';
  if (!code) {
    return NextResponse.json({ error: 'Please enter a trip short code.' }, { status: 400 });
  }

  const slug = await resolveTripSlugByCode(code);
  if (!slug) {
    return NextResponse.json(
      { error: 'No trip found for that code. Double-check the 6-character code or link.' },
      { status: 404 }
    );
  }

  return NextResponse.json({ slug });
}
