import { NextRequest, NextResponse } from 'next/server';
import { getTripBySlug } from '@/lib/storage';

const THEME_BG: Record<string, { bg: string; theme: string }> = {
  neobrutalist: { bg: '#f2f1ec', theme: '#111111' },
  glass: { bg: '#f1f5f9', theme: '#2563eb' },
  postcard: { bg: '#faf6ee', theme: '#c2410c' },
  midnight: { bg: '#0c0d10', theme: '#0c0d10' },
};

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const trip = await getTripBySlug(slug);

  const name = trip ? trip.title : 'PocketTrip';
  const colors = THEME_BG[trip?.theme || 'neobrutalist'] || THEME_BG.neobrutalist;

  const manifest = {
    name: `${name} — PocketTrip`,
    short_name: name.slice(0, 14),
    description: trip
      ? `${trip.destination.city}, ${trip.destination.country} pocket travel companion`
      : 'Bespoke pocket travel companion',
    start_url: `/t/${slug}`,
    scope: `/t/${slug}`,
    display: 'standalone',
    orientation: 'portrait',
    background_color: colors.bg,
    theme_color: colors.theme,
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any maskable',
      },
    ],
  };

  return new NextResponse(JSON.stringify(manifest, null, 2), {
    headers: {
      'Content-Type': 'application/manifest+json',
      'Cache-Control': 'public, max-age=300',
    },
  });
}
