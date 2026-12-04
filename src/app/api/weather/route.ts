import { NextRequest, NextResponse } from 'next/server';
import { WeatherDay } from '@/lib/types';

const WEATHER_MAP: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Rime fog',
  51: 'Light drizzle',
  53: 'Drizzle',
  55: 'Heavy drizzle',
  61: 'Light rain',
  63: 'Rain',
  65: 'Heavy rain',
  71: 'Light snow',
  73: 'Snow',
  75: 'Heavy snow',
  80: 'Rain showers',
  81: 'Heavy showers',
  82: 'Violent showers',
  95: 'Thunderstorm',
};

export async function GET(req: NextRequest) {
  const lat = req.nextUrl.searchParams.get('lat');
  const lng = req.nextUrl.searchParams.get('lng');
  const tz = req.nextUrl.searchParams.get('tz') || 'auto';

  if (!lat || !lng) {
    return NextResponse.json({ days: [] }, { status: 400 });
  }

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lng)}&daily=weathercode,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,windspeed_10m_max,sunrise,sunset&timezone=${encodeURIComponent(tz)}`;
    const res = await fetch(url, { next: { revalidate: 1800 } });
    if (!res.ok) return NextResponse.json({ days: [] });

    const data = await res.json();
    const daily = data.daily;
    if (!daily || !Array.isArray(daily.time)) {
      return NextResponse.json({ days: [] });
    }

    const formatClock = (iso: string) => {
      if (!iso) return '--:--';
      const part = iso.split('T')[1];
      return part ? part.slice(0, 5) : '--:--';
    };

    const days: WeatherDay[] = daily.time.map((dateStr: string, i: number) => {
      const d = new Date(`${dateStr}T12:00:00Z`);
      const dayLabel = d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
      const shortDate = `${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
      const code = Number(daily.weathercode?.[i] ?? 2);
      return {
        date: `${dayLabel} ${shortDate}`,
        isoDate: dateStr,
        dayLabel,
        conditions: WEATHER_MAP[code] || 'Cloudy',
        weatherCode: code,
        high: Math.round(Number(daily.temperature_2m_max?.[i] ?? 0)),
        low: Math.round(Number(daily.temperature_2m_min?.[i] ?? 0)),
        rainProb: Math.round(Number(daily.precipitation_probability_max?.[i] ?? 0)),
        precipMm: Math.round(Number(daily.precipitation_sum?.[i] ?? 0) * 10) / 10,
        windKmh: Math.round(Number(daily.windspeed_10m_max?.[i] ?? 0)),
        sunrise: formatClock(daily.sunrise?.[i]),
        sunset: formatClock(daily.sunset?.[i]),
      };
    });

    return NextResponse.json({ days });
  } catch (err) {
    console.error('Weather API error:', err);
    return NextResponse.json({ days: [] });
  }
}
