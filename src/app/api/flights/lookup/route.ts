import { NextRequest, NextResponse } from 'next/server';
import { callGemini } from '@/lib/ai';

export const maxDuration = 30;

const AIRLINE_NAMES: Record<string, string> = {
  QF: 'Qantas',
  FJ: 'Fiji Airways',
  VA: 'Virgin Australia',
  JQ: 'Jetstar',
  NZ: 'Air New Zealand',
  SQ: 'Singapore Airlines',
  TR: 'Scoot',
  KE: 'Korean Air',
  OZ: 'Asiana Airlines',
  JL: 'Japan Airlines',
  NH: 'ANA',
  CX: 'Cathay Pacific',
  EK: 'Emirates',
  QR: 'Qatar Airways',
  EY: 'Etihad Airways',
  BA: 'British Airways',
  LH: 'Lufthansa',
  AF: 'Air France',
  KL: 'KLM',
  LX: 'SWISS',
  IB: 'Iberia',
  TP: 'TAP Air Portugal',
  AZ: 'ITA Airways',
  TK: 'Turkish Airlines',
  UA: 'United Airlines',
  AA: 'American Airlines',
  DL: 'Delta Air Lines',
  AC: 'Air Canada',
  WN: 'Southwest Airlines',
  B6: 'JetBlue',
  AS: 'Alaska Airlines',
  HA: 'Hawaiian Airlines',
  TG: 'Thai Airways',
  MH: 'Malaysia Airlines',
  GA: 'Garuda Indonesia',
  VN: 'Vietnam Airlines',
  PR: 'Philippine Airlines',
  AK: 'AirAsia',
  D7: 'AirAsia X',
  CI: 'China Airlines',
  BR: 'EVA Air',
  CA: 'Air China',
  MU: 'China Eastern',
  CZ: 'China Southern',
  FR: 'Ryanair',
  U2: 'easyJet',
  ZL: 'Rex Airlines',
  SA: 'South African Airways',
  LA: 'LATAM Airlines',
  AM: 'Aeroméxico',
  SB: 'Aircalin',
  NF: 'Air Vanuatu',
  PX: 'Air Niugini',
  TN: 'Air Tahiti Nui',
};

function parseFlightCode(raw: string): { normalized: string; carrier: string; number: string } | null {
  const cleaned = raw.replace(/[\s-]+/g, '').toUpperCase();
  const match = cleaned.match(/^([A-Z0-9]{2})(\d{1,4})[A-Z]?$/);
  if (!match) return null;
  return {
    normalized: `${match[1]}${match[2]}`,
    carrier: match[1],
    number: match[2],
  };
}

function extractJsonObject(text: string): Record<string, unknown> | null {
  const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    const parsed = JSON.parse(cleaned);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
      } catch {
        return null;
      }
    }
    return null;
  }
}

function cleanTime(val: unknown): string {
  if (typeof val !== 'string') return '';
  const m = val.trim().match(/(\d{1,2}):(\d{2})/);
  if (!m) return '';
  const hh = parseInt(m[1], 10);
  const mm = parseInt(m[2], 10);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return '';
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function cleanIata(val: unknown): string {
  if (typeof val !== 'string') return '';
  const m = val.trim().toUpperCase().match(/\b([A-Z]{3})\b/);
  return m ? m[1] : '';
}

function cleanDate(val: unknown, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const m = val.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : fallback;
}

export async function GET(req: NextRequest) {
  const rawFlight = req.nextUrl.searchParams.get('flight')?.trim() || '';
  const rawDate = req.nextUrl.searchParams.get('date')?.trim() || '';
  const destCity = req.nextUrl.searchParams.get('destCity')?.trim() || '';

  const parsed = parseFlightCode(rawFlight);
  if (!parsed) {
    return NextResponse.json(
      { error: 'Enter a valid flight number like FJ910, QF101, or KE402.' },
      { status: 400 }
    );
  }

  const depDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
    ? rawDate
    : new Date().toISOString().slice(0, 10);
  const knownAirline = AIRLINE_NAMES[parsed.carrier] || '';

  const prompt = `Search the live web for real flight schedule and current flight status information for flight ${parsed.normalized}${knownAirline ? ` (${knownAirline})` : ''} on date ${depDate}${destCity ? ` (trip destination context: ${destCity})` : ''}.

Find:
- Exact airline name
- Departure airport 3-letter IATA code and city name
- Arrival airport 3-letter IATA code and city name
- Local departure time (24-hour HH:mm) and local arrival time (24-hour HH:mm)
- Local arrival date (YYYY-MM-DD — account for +1 day if overnight or crossing the dateline)
- Departure terminal and arrival terminal (if available)
- Departure gate (if live/available)
- Current flight status: e.g. "Scheduled", "On Time", "Delayed", "En Route", "Landed", or "Cancelled"
- Short helpful status note (e.g. flight duration, aircraft, or any live delay/gate update)

If this flight number does not exist or cannot be verified, set "found": false.

Return ONLY a valid JSON object (no markdown fences, no commentary):
{
  "found": true,
  "airline": "${knownAirline || 'Airline Name'}",
  "flightNumber": "${parsed.normalized}",
  "originCode": "SYD",
  "originCity": "Sydney",
  "destCode": "NAN",
  "destCity": "Nadi",
  "depDate": "${depDate}",
  "depTime": "13:10",
  "arrDate": "${depDate}",
  "arrTime": "19:00",
  "terminal": "1",
  "gate": "",
  "arrTerminal": "International",
  "status": "Scheduled",
  "statusNote": "Direct flight · ~3h 50m"
}`;

  try {
    const { text, sources, error } = await callGemini(prompt, { useSearch: true });

    if (error && !text) {
      return NextResponse.json({
        found: false,
        flightNumber: parsed.normalized,
        airline: knownAirline,
        error: 'Live flight lookup is temporarily unavailable — enter route details manually.',
        checkedAt: new Date().toISOString(),
      });
    }

    const obj = extractJsonObject(text);
    const originCode = cleanIata(obj?.originCode);
    const destCode = cleanIata(obj?.destCode);

    if (!obj || obj.found === false || !originCode || !destCode) {
      return NextResponse.json({
        found: false,
        flightNumber: parsed.normalized,
        airline: (typeof obj?.airline === 'string' && obj.airline.trim()) || knownAirline,
        error: `Couldn't find an active route for ${parsed.normalized} on ${depDate}. Double-check the flight number or fill in details manually.`,
        checkedAt: new Date().toISOString(),
      });
    }

    const depTime = cleanTime(obj.depTime);
    const arrTime = cleanTime(obj.arrTime);

    return NextResponse.json({
      found: true,
      flight: {
        flightNumber: parsed.normalized,
        airline:
          (typeof obj.airline === 'string' && obj.airline.trim()) ||
          knownAirline ||
          parsed.carrier,
        originCode,
        originCity:
          (typeof obj.originCity === 'string' && obj.originCity.trim()) || originCode,
        destCode,
        destCity:
          (typeof obj.destCity === 'string' && obj.destCity.trim()) || destCode,
        depDate: cleanDate(obj.depDate, depDate),
        depTime: depTime || '09:00',
        arrDate: cleanDate(obj.arrDate, depDate),
        arrTime: arrTime || '12:00',
        terminal: typeof obj.terminal === 'string' && obj.terminal.trim() ? obj.terminal.trim() : undefined,
        gate: typeof obj.gate === 'string' && obj.gate.trim() ? obj.gate.trim() : undefined,
        arrTerminal:
          typeof obj.arrTerminal === 'string' && obj.arrTerminal.trim()
            ? obj.arrTerminal.trim()
            : undefined,
        status:
          (typeof obj.status === 'string' && obj.status.trim()) || 'Scheduled',
        statusNote:
          typeof obj.statusNote === 'string' && obj.statusNote.trim()
            ? obj.statusNote.trim()
            : undefined,
      },
      sources: sources.slice(0, 3),
      checkedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Flight lookup error:', err);
    return NextResponse.json({
      found: false,
      flightNumber: parsed.normalized,
      airline: knownAirline,
      error: 'Could not check flight right now. Please try again or enter details manually.',
      checkedAt: new Date().toISOString(),
    });
  }
}
