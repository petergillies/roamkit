import { GoogleGenAI } from '@google/genai';
import { DestinationInfo, InfoCard, ItineraryStop, PhraseItem } from './types';
import {
  buildFallbackAllergyCard,
  buildMapLinks,
  buildTaxiCard,
  getCountryDefaults,
} from './countryMeta';

const MODEL_CHAIN = [
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash',
  'gemini-3-flash-preview',
];

function getClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
  if (!apiKey || !apiKey.trim()) return null;
  return new GoogleGenAI({ apiKey: apiKey.trim() });
}

function stripJsonFences(text: string): string {
  return text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
}

function extractJsonArray(text: string): unknown[] | null {
  const cleaned = stripJsonFences(text);
  try {
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed)) return parsed;
    if (parsed && Array.isArray(parsed.stops)) return parsed.stops;
    if (parsed && Array.isArray(parsed.itinerary)) return parsed.itinerary;
    return null;
  } catch {
    const start = cleaned.indexOf('[');
    const end = cleaned.lastIndexOf(']');
    if (start !== -1 && end > start) {
      try {
        const sliced = JSON.parse(cleaned.slice(start, end + 1));
        return Array.isArray(sliced) ? sliced : null;
      } catch {
        return null;
      }
    }
    return null;
  }
}

function extractJsonObject(text: string): Record<string, unknown> | null {
  const cleaned = stripJsonFences(text);
  try {
    const parsed = JSON.parse(cleaned);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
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

interface GenerateOptions {
  json?: boolean;
  useSearch?: boolean;
}

/**
 * Resilient Gemini caller:
 * 1. Tries models in MODEL_CHAIN in order.
 * 2. If Google Search grounding fails for a model (e.g. unsupported on free tier / key),
 *    immediately retries that model without search grounding before moving to the next model.
 */
async function callGemini(
  prompt: string,
  options: GenerateOptions = {}
): Promise<{ text: string; sources: string[]; error?: string }> {
  const ai = getClient();
  if (!ai) {
    return { text: '', sources: [], error: 'NO_API_KEY' };
  }

  let lastError = 'Unknown AI error';

  for (const model of MODEL_CHAIN) {
    const attempts: boolean[] = options.useSearch ? [true, false] : [false];

    for (const withSearch of attempts) {
      try {
        const config: Record<string, unknown> = {};
        if (options.json && !withSearch) {
          config.responseMimeType = 'application/json';
        }
        if (withSearch) {
          config.tools = [{ googleSearch: {} }];
        }

        const res = await ai.models.generateContent({
          model,
          contents: prompt,
          config: Object.keys(config).length > 0 ? config : undefined,
        });

        const text = res.text?.trim() || '';
        if (!text) continue;

        const sources: string[] = [];
        const chunks = res.candidates?.[0]?.groundingMetadata?.groundingChunks;
        if (Array.isArray(chunks)) {
          const urls = chunks
            .map((c: { web?: { uri?: string } }) => c.web?.uri)
            .filter((u): u is string => Boolean(u));
          sources.push(...Array.from(new Set(urls)).slice(0, 3));
        }

        return { text, sources };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        lastError = msg;
        console.warn(`[RoamKit AI] model=${model} search=${withSearch} failed:`, msg);

        // If the API key itself is invalid/unauthorized, fail fast instead of looping all models
        if (
          msg.includes('API_KEY_INVALID') ||
          msg.includes('API key not valid') ||
          msg.includes('401') ||
          msg.includes('403')
        ) {
          return { text: '', sources: [], error: `INVALID_KEY: ${msg}` };
        }
      }
    }
  }

  return { text: '', sources: [], error: lastError };
}

/* ---------------- Bilingual Show-to-Local Cards ---------------- */

export async function generateAllergyCard(
  allergen: string,
  destination: DestinationInfo
): Promise<InfoCard> {
  const fallback = buildFallbackAllergyCard(allergen, destination);
  const prompt = `Create a severe food allergy card for a traveler visiting ${destination.city}, ${destination.country} (local language: ${destination.localLanguageName}).
Allergen / Dietary restriction: "${allergen}".

Return ONLY valid JSON with this exact shape:
{
  "localHeadline": "Short bold warning header in ${destination.localLanguageName}",
  "localBody": "Clear 2-sentence explanation in ${destination.localLanguageName} stating severe allergy and zero tolerance for trace amounts",
  "localBullets": ["3 specific local cuisine hidden-ingredient warnings in ${destination.localLanguageName} (e.g. local broths, pastes, sauces)"],
  "localChecklistTitle": "Short heading for kitchen check in ${destination.localLanguageName}",
  "localChecklist": ["2-3 polite chef check requests in ${destination.localLanguageName} including cross-contamination"],
  "englishHeadline": "Matching bold English warning header",
  "englishBody": "Matching 2-sentence English explanation",
  "englishBullets": ["Matching 3 English hidden-ingredient warnings"],
  "englishChecklistTitle": "Request for the Chef",
  "englishChecklist": ["Matching 2-3 English chef check requests"]
}`;

  const { text } = await callGemini(prompt, { json: true });
  const parsed = text ? extractJsonObject(text) : null;
  if (!parsed) return fallback;

  return {
    ...fallback,
    localHeadline: String(parsed.localHeadline || fallback.localHeadline),
    localBody: String(parsed.localBody || fallback.localBody),
    localBullets: Array.isArray(parsed.localBullets)
      ? parsed.localBullets.map(String)
      : fallback.localBullets,
    localChecklistTitle: String(parsed.localChecklistTitle || fallback.localChecklistTitle || ''),
    localChecklist: Array.isArray(parsed.localChecklist)
      ? parsed.localChecklist.map(String)
      : fallback.localChecklist,
    englishHeadline: String(parsed.englishHeadline || fallback.englishHeadline),
    englishBody: String(parsed.englishBody || fallback.englishBody),
    englishBullets: Array.isArray(parsed.englishBullets)
      ? parsed.englishBullets.map(String)
      : fallback.englishBullets,
    englishChecklistTitle: String(parsed.englishChecklistTitle || fallback.englishChecklistTitle || ''),
    englishChecklist: Array.isArray(parsed.englishChecklist)
      ? parsed.englishChecklist.map(String)
      : fallback.englishChecklist,
  };
}

export async function generateTaxiCard(
  stayName: string,
  address: string,
  destination: DestinationInfo
): Promise<InfoCard> {
  const fallback = buildTaxiCard(stayName, address, destination);
  if (destination.localLanguageCode.startsWith('en')) return fallback;

  const prompt = `Translate this accommodation address into natural local taxi driver instructions in ${destination.localLanguageName} for ${destination.city}, ${destination.country}.
Stay Name: "${stayName}"
Address: "${address}"

Return ONLY valid JSON:
{
  "localHeadline": "Polite 1-line phrase telling the driver to go to the address in ${destination.localLanguageName}",
  "localBody": "The address written clearly in ${destination.localLanguageName} script (keep original address in parentheses if helpful)"
}`;

  const { text } = await callGemini(prompt, { json: true });
  const parsed = text ? extractJsonObject(text) : null;
  if (!parsed) return fallback;

  return {
    ...fallback,
    localHeadline: String(parsed.localHeadline || fallback.localHeadline),
    localBody: String(parsed.localBody || fallback.localBody),
  };
}

export async function generateStarterPhrases(
  destination: DestinationInfo,
  travelerCount: number
): Promise<PhraseItem[]> {
  const defaults = getCountryDefaults(destination.countryCode);
  const fallback: PhraseItem[] = defaults.starterPhrases.map((p, idx) => ({
    ...p,
    id: `phrase-${idx + 1}`,
  }));

  if (destination.localLanguageCode.startsWith('en')) return [];
  if (fallback.length >= 5) return fallback;

  const prompt = `Create 7 essential pocket survival phrases for ${travelerCount > 1 ? `a group of ${travelerCount} travelers` : 'a traveler'} visiting ${destination.city}, ${destination.country} in ${destination.localLanguageName}.
Return ONLY a JSON array of objects:
[{"local":"...","romanization":"...","pronunciation":"simple phonetic guide","english":"...","category":"Basics|Food|Shopping|Essential"}]`;

  const { text } = await callGemini(prompt, { json: true });
  const arr = text ? extractJsonArray(text) : null;
  if (!arr || arr.length === 0) return fallback;

  return arr.slice(0, 8).map((raw, idx) => {
    const p = raw as Record<string, string>;
    return {
      id: `phrase-${idx + 1}`,
      local: p.local || '',
      romanization: p.romanization || '',
      pronunciation: p.pronunciation || '',
      english: p.english || '',
      category: p.category || 'Basics',
    };
  });
}

/* ---------------- Itinerary Generation & Brain-Dump Parsing ---------------- */

function normalizeAiStops(
  items: unknown[],
  destination: DestinationInfo
): ItineraryStop[] {
  const validCategories = ['food', 'sight', 'drink', 'transit', 'shop', 'stay', 'other'];

  return items.slice(0, 20).map((raw, i) => {
    const item = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    const title = String(item.title || 'Untitled Stop').trim();
    const area = String(item.area || destination.city).trim();
    const rawLat = typeof item.lat === 'number' ? item.lat : parseFloat(String(item.lat ?? ''));
    const rawLng = typeof item.lng === 'number' ? item.lng : parseFloat(String(item.lng ?? ''));

    // Sanity check coordinates are roughly within ~2 degrees of destination city
    const hasValidCoords =
      !isNaN(rawLat) &&
      !isNaN(rawLng) &&
      Math.abs(rawLat - destination.lat) < 2.5 &&
      Math.abs(rawLng - destination.lng) < 2.5;

    const lat = hasValidCoords ? rawLat : undefined;
    const lng = hasValidCoords ? rawLng : undefined;

    return {
      id: `stop-${Date.now().toString(36)}-${i}`,
      date: typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date.trim())
        ? item.date.trim()
        : '',
      time: typeof item.time === 'string' && item.time.trim() ? item.time.trim() : 'Flexible',
      title,
      area,
      address: typeof item.address === 'string' ? item.address.trim() : undefined,
      category: (validCategories.includes(String(item.category))
        ? String(item.category)
        : 'other') as ItineraryStop['category'],
      notes: typeof item.notes === 'string' ? item.notes.trim() : '',
      rainSafe: Boolean(item.rainSafe),
      lat,
      lng,
      externalLinks: buildMapLinks(
        `${title} ${area} ${destination.city}`,
        destination.countryCode,
        lat,
        lng
      ),
    };
  });
}

function deterministicLineFallback(
  notes: string,
  destination: DestinationInfo,
  startDate: string
): ItineraryStop[] {
  const lines = notes
    .split(/\r?\n/)
    .map((l) => l.replace(/^[-*•\d.)\s]+/, '').trim())
    .filter((l) => l.length > 2)
    .slice(0, 15);

  const start = new Date(`${startDate}T12:00:00Z`);

  return lines.map((line, i) => {
    // Detect "Day 1:", "Day 2 -" etc.
    let date = '';
    const dayMatch = line.match(/^day\s*(\d+)\s*[:\-–]?\s*(.*)$/i);
    let cleanTitle = line;
    if (dayMatch && !isNaN(start.getTime())) {
      const offset = Math.max(0, parseInt(dayMatch[1], 10) - 1);
      const d = new Date(start);
      d.setUTCDate(d.getUTCDate() + offset);
      date = d.toISOString().slice(0, 10);
      cleanTitle = dayMatch[2]?.trim() || line;
    }

    const lower = cleanTitle.toLowerCase();
    const rainSafe =
      lower.includes('rain') ||
      lower.includes('museum') ||
      lower.includes('market') ||
      lower.includes('bar') ||
      lower.includes('cafe') ||
      lower.includes('coffee') ||
      lower.includes('dinner') ||
      lower.includes('ramen') ||
      lower.includes('food') ||
      lower.includes('shop');

    const category: ItineraryStop['category'] =
      lower.includes('bar') || lower.includes('beer') || lower.includes('cocktail') || lower.includes('izakaya')
        ? 'drink'
        : lower.includes('dinner') || lower.includes('lunch') || lower.includes('food') || lower.includes('ramen') || lower.includes('market') || lower.includes('cafe') || lower.includes('coffee')
        ? 'food'
        : lower.includes('shop') || lower.includes('vinyl') || lower.includes('mall')
        ? 'shop'
        : 'sight';

    return {
      id: `stop-${Date.now().toString(36)}-${i}`,
      date,
      time: date ? 'Flexible' : 'Flexible',
      title: cleanTitle.slice(0, 90),
      area: destination.city,
      category,
      notes: '',
      rainSafe,
      externalLinks: buildMapLinks(`${cleanTitle} ${destination.city}`, destination.countryCode),
    };
  });
}

function buildDateList(startDate: string, endDate: string, maxDays = 6): string[] {
  const start = new Date(`${startDate}T12:00:00Z`);
  const end = new Date(`${endDate}T12:00:00Z`);
  if (isNaN(start.getTime())) return [];
  const total = isNaN(end.getTime())
    ? 3
    : Math.max(1, Math.min(maxDays, Math.round((end.getTime() - start.getTime()) / 86400000) + 1));

  const out: string[] = [];
  for (let i = 0; i < total; i++) {
    const d = new Date(start);
    d.setUTCDate(d.getUTCDate() + i);
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

export async function parseBrainDumpNotes(
  notes: string,
  destination: DestinationInfo,
  startDate: string
): Promise<ItineraryStop[]> {
  const trimmed = notes.trim();
  if (!trimmed) return [];

  const prompt = `Extract travel itinerary stops / ideas from these rough notes for a trip to ${destination.city}, ${destination.country} (center lat ${destination.lat}, lng ${destination.lng}) starting ${startDate}.
Notes:
"""
${trimmed.slice(0, 4000)}
"""

Return ONLY a JSON array (max 15 items) where each object has:
{
  "date": "YYYY-MM-DD if a specific day/date is mentioned (relative to ${startDate}), otherwise empty string",
  "time": "HH:mm or Morning/Afternoon/Evening/Flexible",
  "title": "Short activity or place name",
  "area": "Neighborhood or district in ${destination.city}",
  "category": "food|sight|drink|transit|shop|stay|other",
  "notes": "Useful tip or note from input",
  "rainSafe": true or false (true for indoor restaurants, museums, covered markets, bars, cafes),
  "lat": approximate latitude number near ${destination.lat},
  "lng": approximate longitude number near ${destination.lng}
}`;

  const { text } = await callGemini(prompt, { json: true });
  const arr = text ? extractJsonArray(text) : null;
  if (arr && arr.length > 0) {
    return normalizeAiStops(arr, destination);
  }

  // Always preserve the user's notes via deterministic fallback if AI is unavailable
  return deterministicLineFallback(trimmed, destination, startDate);
}

export interface StarterItineraryInput {
  destination: DestinationInfo;
  startDate: string;
  endDate: string;
  travelerCount: number;
  vibes?: string[];
  pace?: 'relaxed' | 'balanced' | 'packed';
  stayName?: string;
  stayAddress?: string;
  allergies?: string[];
  notes?: string;
}

export async function generateStarterItinerary(
  input: StarterItineraryInput
): Promise<{ stops: ItineraryStop[]; usedAi: boolean; error?: string }> {
  const { destination, startDate, endDate, travelerCount, vibes = [], pace = 'balanced', stayName, stayAddress, allergies = [], notes = '' } = input;
  const dates = buildDateList(startDate, endDate, 5);
  const stopsPerDay = pace === 'relaxed' ? 2 : pace === 'packed' ? 4 : 3;

  const prompt = `You are an expert local travel planner creating a realistic, rough, pocket-friendly itinerary for ${travelerCount > 1 ? `a group of ${travelerCount} travelers` : 'a solo traveler'} visiting ${destination.city}, ${destination.country} (city center lat ${destination.lat}, lng ${destination.lng}).

DATES TO COVER: ${dates.join(', ')} (plus include 2 unscheduled Flexible rainy-day/backup ideas with "date": "").
PACE: ${pace} (~${stopsPerDay} stops per day, max 14 total stops).
INTERESTS / VIBES: ${vibes.length > 0 ? vibes.join(', ') : 'great local food, iconic neighborhoods, atmospheric bars/cafes, cultural highlights'}.
BASE STAY: ${stayName || stayAddress ? `${stayName || ''} ${stayAddress || ''}`.trim() : 'Central neighborhood'}.
DIETARY / ALLERGIES TO KEEP IN MIND: ${allergies.length > 0 ? allergies.join(', ') : 'None'}.
USER NOTES / MUST-DOS TO INCORPORATE:
"""
${notes.trim().slice(0, 3000) || 'None provided — suggest your best curated local hits!'}
"""

Return ONLY a JSON array of 8 to 14 real, specific places/neighborhoods in ${destination.city}. Every item MUST have:
{
  "date": "YYYY-MM-DD from the dates above, or empty string for the 2 Flexible backup ideas",
  "time": "HH:mm like 10:00, 13:00, 19:30, or Flexible",
  "title": "Specific real landmark, market, neighborhood, cafe, or restaurant name",
  "area": "District or neighborhood name",
  "category": "food|sight|drink|shop|transit|other",
  "notes": "1-2 punchy, practical local tips (what to order, best vibe, rain note, or allergy tip)",
  "rainSafe": true or false (include at least 40% rainSafe indoor/covered spots),
  "lat": real latitude number for this spot,
  "lng": real longitude number for this spot
}`;

  const { text, error } = await callGemini(prompt, { json: true });
  const arr = text ? extractJsonArray(text) : null;
  if (arr && arr.length > 0) {
    return { stops: normalizeAiStops(arr, destination), usedAi: true };
  }

  // Fallback: preserve any notes + create a helpful multi-day skeleton
  const fromNotes = notes.trim()
    ? deterministicLineFallback(notes, destination, startDate)
    : [];

  if (fromNotes.length > 0) {
    return { stops: fromNotes, usedAi: false, error };
  }

  const vibeLabel = vibes.length > 0 ? vibes.slice(0, 3).join(', ') : 'local food, markets & neighborhood walks';
  const skeleton: ItineraryStop[] = [
    {
      id: `stop-skel-1`,
      date: dates[0] || startDate,
      time: '15:00',
      title: `Arrive & Explore ${stayName || destination.city}`,
      area: stayName || destination.city,
      address: stayAddress || `${destination.city}, ${destination.country}`,
      category: 'sight',
      notes: `Drop bags, wander your neighborhood, and kick off with ${vibeLabel}.`,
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
    ...(dates[1]
      ? [
          {
            id: `stop-skel-2`,
            date: dates[1],
            time: '10:00',
            title: `${destination.city} Highlights & Local Lunch`,
            area: destination.city,
            category: 'food' as const,
            notes: 'Tap "✨ AI Plan / Import" above to auto-fill specific restaurants and stops, or tap "+ Add Stop" to customize.',
            rainSafe: true,
            lat: destination.lat + 0.006,
            lng: destination.lng + 0.006,
            externalLinks: buildMapLinks(`${destination.city} top sights`, destination.countryCode),
          },
        ]
      : []),
    {
      id: `stop-skel-flex`,
      date: '',
      time: 'Flexible',
      title: `Rainy-Day Museum or Covered Market`,
      area: destination.city,
      category: 'sight',
      notes: 'Keep indoor backups here in Ideas so they light up when you flip Rain Mode.',
      rainSafe: true,
      externalLinks: buildMapLinks(`best indoor museums markets ${destination.city}`, destination.countryCode),
    },
  ];

  return { stops: skeleton, usedAi: false, error };
}

/* ---------------- Place Context, Translate & Chat ---------------- */

export async function getPlaceKnowledge(
  title: string,
  area: string | undefined,
  destination: DestinationInfo
): Promise<string> {
  const prompt = `Tell me about "${title}" in ${area ? `${area}, ` : ''}${destination.city}, ${destination.country}.
Write 2-3 concise, engaging paragraphs explaining what this place is, why locals or travelers love it, and 1 practical on-the-ground tip (best time to go, what to order, or nearby vibe). Avoid markdown headers.`;

  const { text, sources, error } = await callGemini(prompt, { useSearch: true });
  if (!text) {
    if (error === 'NO_API_KEY') {
      return `${title} (${area || destination.city}) is on your ${destination.city} plan. Add a GEMINI_API_KEY environment variable in Vercel to unlock live AI cultural insights and local tips.`;
    }
    return `Could not load AI local tips right now (${error?.slice(0, 100) || 'service error'}). Tap Maps to see live reviews and hours for ${title}.`;
  }

  if (sources.length > 0) {
    return `${text}\n\nSources:\n${sources.map((u) => `- ${u}`).join('\n')}`;
  }
  return text;
}

export async function translateToLocal(
  phrase: string,
  destination: DestinationInfo
): Promise<{ local: string; romanization: string; pronunciation: string; raw: string }> {
  const prompt = `Translate this traveler phrase into natural, polite ${destination.localLanguageName} (for ${destination.country}):
"${phrase}"

Return ONLY valid JSON:
{
  "local": "Native script translation",
  "romanization": "Standard romanization (or same text if Latin script)",
  "pronunciation": "Easy English phonetic pronunciation tip"
}`;

  const { text, error } = await callGemini(prompt, { json: true });
  const parsed = text ? extractJsonObject(text) : null;

  if (!parsed) {
    const hint =
      error === 'NO_API_KEY'
        ? 'Add GEMINI_API_KEY in Vercel to enable live AI translation.'
        : `Translation unavailable right now (${error?.slice(0, 90) || 'retry in a moment'}).`;
    return {
      local: phrase,
      romanization: '',
      pronunciation: hint,
      raw: `${phrase}\n(${hint})`,
    };
  }

  const local = String(parsed.local || phrase);
  const romanization = String(parsed.romanization || '');
  const pronunciation = String(parsed.pronunciation || '');
  return {
    local,
    romanization,
    pronunciation,
    raw: [local, romanization, pronunciation].filter(Boolean).join('\n'),
  };
}

export async function askTripAssistant(
  question: string,
  context: {
    tripTitle: string;
    destination: DestinationInfo;
    itinerarySummary: string;
    staySummary: string;
    allergySummary: string;
  }
): Promise<string> {
  const prompt = `You are a sharp, friendly, concise local travel companion for "${context.tripTitle}" in ${context.destination.city}, ${context.destination.country}.
Keep answers practical and phone-readable (short paragraphs or crisp bullet points).

TRIP CONTEXT:
- Base Stay: ${context.staySummary || 'Not specified'}
- Dietary / Allergies: ${context.allergySummary || 'None noted'}
- Rough Plan:
${context.itinerarySummary || 'Flexible / open schedule'}

USER QUESTION: ${question}`;

  const { text, sources, error } = await callGemini(prompt, { useSearch: true });
  if (!text) {
    if (error === 'NO_API_KEY') {
      return `I'm your ${context.destination.city} travel companion! Add GEMINI_API_KEY in your Vercel Environment Variables (and redeploy) to enable live AI chat.`;
    }
    if (error?.startsWith('INVALID_KEY')) {
      return `Your server's GEMINI_API_KEY looks invalid or lacks permission. Double-check the key in Vercel → Settings → Environment Variables and redeploy.`;
    }
    if (error?.includes('429') || error?.toLowerCase().includes('quota')) {
      return `Gemini rate limit reached (429). Wait ~30 seconds and ask again!`;
    }
    return `AI Guide hit a snag (${error?.slice(0, 120) || 'unknown error'}). Please try again in a moment.`;
  }

  if (sources.length > 0) {
    return `${text}\n\nSources:\n${sources.map((u) => `- ${u}`).join('\n')}`;
  }
  return text;
}
