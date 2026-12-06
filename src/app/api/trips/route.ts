import { NextRequest, NextResponse } from 'next/server';
import {
  buildEmergencyCard,
  getCountryDefaults,
  isEnglishSpeakingCountry,
} from '@/lib/countryMeta';
import {
  generateAllergyCard,
  generateStarterItinerary,
  generateStarterPhrases,
  generateTaxiCard,
  parseBrainDumpNotes,
} from '@/lib/ai';
import {
  generateShortCode,
  hashPasscode,
  listShowcaseTrips,
  saveTrip,
  signUnlockToken,
  slugifyTitle,
  toPublicTrip,
} from '@/lib/storage';
import { ChecklistItem, DestinationInfo, InfoCard, StayInfo, Trip } from '@/lib/types';

export const maxDuration = 60;

export async function GET() {
  try {
    const trips = await listShowcaseTrips();
    return NextResponse.json({ trips });
  } catch (err) {
    console.error('GET /api/trips error:', err);
    return NextResponse.json({ error: 'Failed to load trips' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const title = String(body.title || '').trim();
    if (!title) {
      return NextResponse.json({ error: 'Trip title is required' }, { status: 400 });
    }

    const rawDest = body.destination || {};
    const countryCode = String(rawDest.countryCode || 'US').toUpperCase();
    const defaults = getCountryDefaults(countryCode);

    const destination: DestinationInfo = {
      city: String(rawDest.city || title).trim(),
      country: String(rawDest.country || '').trim() || countryCode,
      countryCode,
      lat: Number(rawDest.lat) || 35.6762,
      lng: Number(rawDest.lng) || 139.6503,
      timezone: String(rawDest.timezone || 'UTC'),
      localLanguageCode: String(rawDest.localLanguageCode || defaults.localLanguageCode),
      localLanguageName: String(rawDest.localLanguageName || defaults.localLanguageName),
      localCurrency: String(rawDest.localCurrency || defaults.localCurrency),
      emergencyNumbers: defaults.emergencyNumbers,
    };

    const travelersRaw: string[] = Array.isArray(body.travelers)
      ? body.travelers.map((t: unknown) => String(t).trim()).filter(Boolean)
      : ['Me'];

    const travelers = (travelersRaw.length > 0 ? travelersRaw : ['Me']).map((name, idx) => ({
      id: `tr-${idx + 1}`,
      name,
    }));

    const isGroup = travelers.length > 1;
    const needsLanguage = !isEnglishSpeakingCountry(destination.countryCode);

    const autoGenerateRequested = body.autoGenerateItinerary !== false || Boolean(String(body.brainDump || '').trim());

    const enabledModules = {
      itinerary: autoGenerateRequested ? true : (body.enabledModules?.itinerary ?? true),
      map: body.enabledModules?.map ?? true,
      cards: body.enabledModules?.cards ?? true,
      language: body.enabledModules?.language ?? needsLanguage,
      logistics: body.enabledModules?.logistics ?? true,
      budget: body.enabledModules?.budget ?? isGroup,
      aiGuide: body.enabledModules?.aiGuide ?? true,
    };

    const stays: StayInfo[] = [];
    const stayName = String(body.stayName || '').trim();
    const stayAddress = String(body.stayAddress || '').trim();
    const stayLat = typeof body.stayLat === 'number' && !isNaN(body.stayLat) ? body.stayLat : destination.lat;
    const stayLng = typeof body.stayLng === 'number' && !isNaN(body.stayLng) ? body.stayLng : destination.lng;
    if (stayName || stayAddress) {
      stays.push({
        id: 'stay-1',
        name: stayName || `${destination.city} Stay`,
        address: stayAddress || destination.city,
        bookingUrl: String(body.stayBookingUrl || '').trim() || undefined,
        checkIn: String(body.stayCheckIn || '').trim() || undefined,
        checkOut: String(body.stayCheckOut || '').trim() || undefined,
        lat: stayLat,
        lng: stayLng,
      });
    }

    const allergies: string[] = Array.isArray(body.allergies)
      ? body.allergies.map((a: unknown) => String(a).trim()).filter(Boolean)
      : [];

    const vibes: string[] = Array.isArray(body.vibes)
      ? body.vibes.map((v: unknown) => String(v).trim()).filter(Boolean)
      : [];

    const pace = ['relaxed', 'balanced', 'packed'].includes(body.pace)
      ? (body.pace as 'relaxed' | 'balanced' | 'packed')
      : 'balanced';

    const autoGenerateItinerary = body.autoGenerateItinerary !== false;

    // Build Info Cards in parallel (Taxi + Allergy/Dietary)
    const cardPromises: Promise<InfoCard>[] = [];
    if (stayAddress) {
      cardPromises.push(generateTaxiCard(stayName || 'Our Stay', stayAddress, destination));
    }
    for (const allergen of allergies.slice(0, 4)) {
      cardPromises.push(generateAllergyCard(allergen, destination));
    }

    const startDate = String(body.startDate || new Date().toISOString().slice(0, 10));
    const endDate = String(body.endDate || startDate);
    const brainDump = String(body.brainDump || '');

    // Generate itinerary + Local Brief & Holidays card from prompt, vibes, dates & notes
    const itineraryPromise = autoGenerateItinerary
      ? generateStarterItinerary({
          destination,
          startDate,
          endDate,
          travelerCount: travelers.length,
          vibes,
          pace,
          stayName,
          stayAddress,
          allergies,
          notes: brainDump,
        })
      : brainDump.trim()
      ? parseBrainDumpNotes(brainDump, destination, startDate).then((stops) => ({
          stops,
          tripBriefCard: undefined,
          usedAi: true,
        }))
      : Promise.resolve({ stops: [], tripBriefCard: undefined, usedAi: false });

    const [generatedCards, starterPhrases, itineraryResult] = await Promise.all([
      Promise.all(cardPromises),
      enabledModules.language
        ? generateStarterPhrases(destination, travelers.length)
        : Promise.resolve([]),
      itineraryPromise,
    ]);

    const itinerary = itineraryResult.stops;
    const infoCards: InfoCard[] = [
      ...generatedCards,
      ...(itineraryResult.tripBriefCard ? [itineraryResult.tripBriefCard] : []),
      buildEmergencyCard(destination),
    ];

    const checklist: ChecklistItem[] = [
      { id: 'chk-1', text: 'Passport & travel insurance saved offline', category: 'before', done: false },
      { id: 'chk-2', text: `Set up ${destination.country} eSIM or roaming plan`, category: 'before', done: false },
      {
        id: 'chk-3',
        text: `Download offline map for ${destination.city}`,
        category: 'before',
        done: false,
      },
      { id: 'chk-4', text: 'Pack power bank & universal plug adapter', category: 'packing', done: false },
    ];

    const rawPasscode = String(body.passcode || '').trim();
    const passcodeHash = rawPasscode ? hashPasscode(rawPasscode) : undefined;

    const customSlug = String(body.slug || '')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 36);
    const slug = customSlug || slugifyTitle(title);

    const now = new Date().toISOString();
    const theme = ['neobrutalist', 'glass', 'postcard', 'midnight'].includes(body.theme)
      ? body.theme
      : 'neobrutalist';

    const newTrip: Trip = {
      id: `trip-${Date.now().toString(36)}`,
      slug,
      shortCode: generateShortCode(),
      title,
      subtitle:
        String(body.subtitle || '').trim() ||
        `${destination.city} • ${travelers.length > 1 ? `${travelers.length} Travelers` : 'Solo Travel Kit'}`,
      theme,
      defaultMode: theme === 'midnight' ? 'dark' : 'light',
      passcodeHash,
      allowGroupEdits: body.allowGroupEdits ?? true,
      createdAt: now,
      updatedAt: now,
      destination,
      startDate,
      endDate,
      homeCurrency: String(body.homeCurrency || 'USD').toUpperCase(),
      travelers,
      enabledModules,
      customMapEmbedUrl: String(body.customMapEmbedUrl || '').trim() || undefined,
      infoCards,
      itinerary,
      stays,
      flights: [],
      checklist,
      phrases: starterPhrases,
      expenses: [],
    };

    const saved = await saveTrip(newTrip);
    const response = NextResponse.json({ trip: toPublicTrip(saved) }, { status: 201 });

    // Auto-unlock for the creator's browser
    if (passcodeHash) {
      response.cookies.set(`rk_unlock_${saved.slug}`, signUnlockToken(saved.slug, passcodeHash), {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 30,
      });
    }

    return response;
  } catch (err) {
    console.error('POST /api/trips error:', err);
    return NextResponse.json({ error: 'Failed to create trip' }, { status: 500 });
  }
}
