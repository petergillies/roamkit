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

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    name?: string;
    housenumber?: string;
    street?: string;
    district?: string;
    locality?: string;
    city?: string;
    county?: string;
    state?: string;
    postcode?: string;
    country?: string;
    countrycode?: string;
    osm_value?: string;
  };
}

interface PlaceSuggestion {
  label: string;
  name: string;
  fullAddress: string;
  area: string;
  lat: number;
  lng: number;
}

function formatPhotonAddress(props: NonNullable<PhotonFeature['properties']>): {
  name: string;
  fullAddress: string;
  area: string;
} {
  const streetLine = [props.housenumber, props.street].filter(Boolean).join(' ').trim();
  const area = props.district || props.locality || props.city || props.county || '';
  const cityOrState = [props.city, props.state, props.postcode]
    .filter((v, idx, arr) => Boolean(v) && arr.indexOf(v) === idx)
    .join(', ');

  const parts: string[] = [];
  if (props.name && props.name !== streetLine && props.name !== props.city) {
    parts.push(props.name);
  }
  if (streetLine) parts.push(streetLine);
  if (props.district && props.district !== props.name && props.district !== props.city) {
    parts.push(props.district);
  }
  if (cityOrState && !parts.includes(cityOrState)) parts.push(cityOrState);
  if (props.country && !parts.includes(props.country)) parts.push(props.country);

  const fullAddress = parts.filter(Boolean).join(', ');
  const name = props.name || streetLine || area || fullAddress;
  return { name, fullAddress: fullAddress || name, area };
}

async function searchPlacesSmart(params: {
  q: string;
  lat?: number;
  lng?: number;
  city?: string;
  country?: string;
  countryCode?: string;
}): Promise<PlaceSuggestion[]> {
  const { q, lat, lng, city, country, countryCode } = params;
  const results: PlaceSuggestion[] = [];
  const seen = new Set<string>();

  const pushUnique = (item: PlaceSuggestion) => {
    const key = `${item.fullAddress.toLowerCase()}|${item.lat.toFixed(4)}|${item.lng.toFixed(4)}`;
    if (seen.has(key) || !item.fullAddress) return;
    seen.add(key);
    results.push(item);
  };

  // 1. Photon (OpenStreetMap instant typeahead with proximity bias)
  try {
    const photonParams = new URLSearchParams({
      q,
      limit: '6',
      lang: 'en',
    });
    if (typeof lat === 'number' && typeof lng === 'number' && !isNaN(lat) && !isNaN(lng)) {
      photonParams.set('lat', String(lat));
      photonParams.set('lon', String(lng));
    }

    const photonRes = await fetch(`https://photon.komoot.io/api/?${photonParams.toString()}`, {
      headers: { 'User-Agent': 'RoamKit/1.0 (travel companion)' },
    });

    if (photonRes.ok) {
      const data = (await photonRes.json()) as { features?: PhotonFeature[] };
      for (const feat of data.features || []) {
        const coords = feat.geometry?.coordinates;
        const props = feat.properties;
        if (!coords || coords.length < 2 || !props) continue;

        // If user passed a countryCode, prioritize matches in that country first
        const featCc = (props.countrycode || '').toUpperCase();
        if (countryCode && featCc && featCc !== countryCode.toUpperCase()) {
          continue;
        }

        const formatted = formatPhotonAddress(props);
        pushUnique({
          label: formatted.fullAddress,
          name: formatted.name,
          fullAddress: formatted.fullAddress,
          area: formatted.area,
          lat: coords[1],
          lng: coords[0],
        });
      }

      // If country-filtered Photon returned nothing, include unfiltered Photon hits
      if (results.length === 0) {
        for (const feat of data.features || []) {
          const coords = feat.geometry?.coordinates;
          const props = feat.properties;
          if (!coords || coords.length < 2 || !props) continue;
          const formatted = formatPhotonAddress(props);
          pushUnique({
            label: formatted.fullAddress,
            name: formatted.name,
            fullAddress: formatted.fullAddress,
            area: formatted.area,
            lat: coords[1],
            lng: coords[0],
          });
        }
      }
    }
  } catch {
    // Fall through to Nominatim
  }

  // 2. Nominatim fallback (especially strong for full street numbers & hotels when paired with city/country)
  if (results.length < 3) {
    try {
      const contextualQuery =
        city && !q.toLowerCase().includes(city.toLowerCase())
          ? `${q}, ${city}${country ? `, ${country}` : ''}`
          : q;

      const nomParams = new URLSearchParams({
        format: 'json',
        addressdetails: '1',
        limit: '5',
        q: contextualQuery,
      });
      if (countryCode) {
        nomParams.set('countrycodes', countryCode.toLowerCase());
      }

      const nomRes = await fetch(
        `https://nominatim.openstreetmap.org/search?${nomParams.toString()}`,
        {
          headers: { 'User-Agent': 'RoamKit/1.0 (travel companion)' },
        }
      );

      if (nomRes.ok) {
        const data = (await nomRes.json()) as Array<{
          display_name: string;
          name?: string;
          lat: string;
          lon: string;
          address?: Record<string, string>;
        }>;
        for (const d of data) {
          const parsedLat = parseFloat(d.lat);
          const parsedLng = parseFloat(d.lon);
          if (isNaN(parsedLat) || isNaN(parsedLng)) continue;
          const addr = d.address || {};
          const area = addr.suburb || addr.neighbourhood || addr.city || addr.town || addr.village || '';
          const primaryName =
            d.name ||
            addr.hotel ||
            addr.tourism ||
            [addr.house_number, addr.road].filter(Boolean).join(' ') ||
            d.display_name.split(',')[0].trim();

          pushUnique({
            label: d.display_name,
            name: primaryName,
            fullAddress: d.display_name,
            area,
            lat: parsedLat,
            lng: parsedLng,
          });
        }
      }
    } catch {
      // ignore
    }
  }

  return results.slice(0, 6);
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q')?.trim() || '';
  const mode = req.nextUrl.searchParams.get('mode') || 'city';

  if (q.length < 2) {
    return NextResponse.json({ results: [] });
  }

  try {
    if (mode === 'place' || mode === 'address') {
      const latParam = req.nextUrl.searchParams.get('lat');
      const lngParam = req.nextUrl.searchParams.get('lng');
      const city = req.nextUrl.searchParams.get('city')?.trim() || undefined;
      const country = req.nextUrl.searchParams.get('country')?.trim() || undefined;
      const countryCode = req.nextUrl.searchParams.get('countryCode')?.trim() || undefined;

      const results = await searchPlacesSmart({
        q,
        lat: latParam ? parseFloat(latParam) : undefined,
        lng: lngParam ? parseFloat(lngParam) : undefined,
        city,
        country,
        countryCode,
      });

      return NextResponse.json({ results });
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
