import { NextRequest, NextResponse } from 'next/server';
import {
  buildEmergencyCard,
  buildMapLinks,
  getCountryDefaults,
  isEnglishSpeakingCountry,
} from '@/lib/countryMeta';
import {
  generateAllergyCard,
  generateStarterPhrases,
  generateTaxiCard,
  parseBrainDumpNotes,
} from '@/lib/ai';
import {
  hashPasscode,
  listShowcaseTrips,
  saveTrip,
  signUnlockToken,
  slugifyTitle,
  toPublicTrip,
} from '@/lib/storage';
import { ChecklistItem, DestinationInfo, InfoCard, StayInfo, Trip } from '@/lib/types';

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

    const enabledModules = {
      itinerary: body.enabledModules?.itinerary ?? true,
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
    if (stayName || stayAddress) {
      stays.push({
        id: 'stay-1',
        name: stayName || `${destination.city} Stay`,
        address: stayAddress || destination.city,
        bookingUrl: String(body.stayBookingUrl || '').trim() || undefined,
        checkIn: String(body.stayCheckIn || '').trim() || undefined,
        checkOut: String(body.stayCheckOut || '').trim() || undefined,
        lat: destination.lat,
        lng: destination.lng,
      });
    }

    // Build Info Cards in parallel (Taxi + Allergy/Dietary + Emergency)
    const cardPromises: Promise<InfoCard>[] = [];
    if (stayAddress) {
      cardPromises.push(generateTaxiCard(stayName || 'Our Stay', stayAddress, destination));
    }

    const allergies: string[] = Array.isArray(body.allergies)
      ? body.allergies.map((a: unknown) => String(a).trim()).filter(Boolean)
      : [];

    for (const allergen of allergies.slice(0, 4)) {
      cardPromises.push(generateAllergyCard(allergen, destination));
    }

    const startDate = String(body.startDate || new Date().toISOString().slice(0, 10));
    const endDate = String(body.endDate || startDate);
    const brainDump = String(body.brainDump || '');

    const [generatedCards, starterPhrases, parsedStops] = await Promise.all([
      Promise.all(cardPromises),
      enabledModules.language ? generateStarterPhrases(destination, travelers.length) : Promise.resolve([]),
      brainDump.trim() ? parseBrainDumpNotes(brainDump, destination, startDate) : Promise.resolve([]),
    ]);

    const infoCards: InfoCard[] = [...generatedCards, buildEmergencyCard(destination)];

    // Add a starter itinerary item if none were parsed so the schedule feels alive
    const itinerary =
      parsedStops.length > 0
        ? parsedStops
        : [
            {
              id: 'stop-welcome-1',
              date: startDate,
              time: 'Afternoon',
              title: `Arrive & Explore ${destination.city}`,
              area: stayName || destination.city,
              address: stayAddress || `${destination.city}, ${destination.country}`,
              category: 'sight' as const,
              notes: 'Drop bags, grab a coffee or first local meal, and get your bearings.',
              rainSafe: true,
              lat: destination.lat,
              lng: destination.lng,
              externalLinks: buildMapLinks(
                stayAddress || `${destination.city} ${destination.country}`,
                destination.countryCode,
                destination.lat,
                destination.lng
              ),
            },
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
      title,
      subtitle: String(body.subtitle || '').trim() || `${destination.city} • ${travelers.length > 1 ? `${travelers.length} Travelers` : 'Solo Pocket Guide'}`,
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
      response.cookies.set(`pt_unlock_${saved.slug}`, signUnlockToken(saved.slug, passcodeHash), {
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
