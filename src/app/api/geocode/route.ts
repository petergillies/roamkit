import { NextRequest, NextResponse } from 'next/server';
import { getCountryDefaults } from '@/lib/countryMeta';

interface OpenMeteoGeoResult {
  id: number;
  name: string;
  country: string;
  country_code: string;
  admin1?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q')?.trim() || '';
  const mode = req.nextUrl.searchParams.get('mode') || 'city';

  if (q.length < 2) {
    return NextResponse.json({ results: [] });
  }

  try {
    if (mode === 'place') {
      // Nominatim search for street/landmark coordinates
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(q)}`;
      const res = await fetch(url, {
        headers: { 'User-Agent': 'PocketTrip/1.0 (bespoke travel companion)' },
      });
      if (!res.ok) return NextResponse.json({ results: [] });
      const data = (await res.json()) as Array<{
        display_name: string;
        lat: string;
        lon: string;
      }>;
      return NextResponse.json({
        results: data.map((d) => ({
          label: d.display_name,
          lat: parseFloat(d.lat),
          lng: parseFloat(d.lon),
        })),
      });
    }

    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`;
    const res = await fetch(url);
    if (!res.ok) return NextResponse.json({ results: [] });

    const data = (await res.json()) as { results?: OpenMeteoGeoResult[] };
    const results = (data.results || []).map((item) => {
      const defaults = getCountryDefaults(item.country_code);
      return {
        id: item.id,
        city: item.name,
        region: item.admin1 || '',
        country: item.country || item.country_code,
        countryCode: (item.country_code || 'US').toUpperCase(),
        lat: item.latitude,
        lng: item.longitude,
        timezone: item.timezone || 'UTC',
        localLanguageCode: defaults.localLanguageCode,
        localLanguageName: defaults.localLanguageName,
        localCurrency: defaults.localCurrency,
      };
    });

    return NextResponse.json({ results });
  } catch (err) {
    console.error('Geocode error:', err);
    return NextResponse.json({ results: [] });
  }
}
