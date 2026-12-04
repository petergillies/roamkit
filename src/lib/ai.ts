import { GoogleGenAI } from '@google/genai';
import { DestinationInfo, InfoCard, ItineraryStop, PhraseItem } from './types';
import { buildFallbackAllergyCard, buildMapLinks, buildTaxiCard, getCountryDefaults } from './countryMeta';

const MODEL = 'gemini-2.5-flash';

function getClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

function stripJsonFences(text: string): string {
  return text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
}

export async function generateAllergyCard(
  allergen: string,
  destination: DestinationInfo
): Promise<InfoCard> {
  const fallback = buildFallbackAllergyCard(allergen, destination);
  const ai = getClient();
  if (!ai) return fallback;

  try {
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

    const res = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: { responseMimeType: 'application/json' },
    });

    const parsed = JSON.parse(stripJsonFences(res.text || '{}'));
    return {
      ...fallback,
      localHeadline: parsed.localHeadline || fallback.localHeadline,
      localBody: parsed.localBody || fallback.localBody,
      localBullets: Array.isArray(parsed.localBullets) ? parsed.localBullets : fallback.localBullets,
      localChecklistTitle: parsed.localChecklistTitle || fallback.localChecklistTitle,
      localChecklist: Array.isArray(parsed.localChecklist) ? parsed.localChecklist : fallback.localChecklist,
      englishHeadline: parsed.englishHeadline || fallback.englishHeadline,
      englishBody: parsed.englishBody || fallback.englishBody,
      englishBullets: Array.isArray(parsed.englishBullets) ? parsed.englishBullets : fallback.englishBullets,
      englishChecklistTitle: parsed.englishChecklistTitle || fallback.englishChecklistTitle,
      englishChecklist: Array.isArray(parsed.englishChecklist) ? parsed.englishChecklist : fallback.englishChecklist,
    };
  } catch (err) {
    console.warn('AI allergy card generation failed, using fallback:', err);
    return fallback;
  }
}

export async function generateTaxiCard(
  stayName: string,
  address: string,
  destination: DestinationInfo
): Promise<InfoCard> {
  const fallback = buildTaxiCard(stayName, address, destination);
  const ai = getClient();
  if (!ai || destination.localLanguageCode.startsWith('en')) return fallback;

  try {
    const prompt = `Translate this accommodation address into natural local taxi driver instructions in ${destination.localLanguageName} for ${destination.city}, ${destination.country}.
Stay Name: "${stayName}"
Address: "${address}"

Return ONLY valid JSON:
{
  "localHeadline": "Polite 1-line phrase telling the driver to go to the address in ${destination.localLanguageName}",
  "localBody": "The address written clearly in ${destination.localLanguageName} script (keep original address in parentheses if helpful)"
}`;

    const res = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: { responseMimeType: 'application/json' },
    });

    const parsed = JSON.parse(stripJsonFences(res.text || '{}'));
    return {
      ...fallback,
      localHeadline: parsed.localHeadline || fallback.localHeadline,
      localBody: parsed.localBody || fallback.localBody,
    };
  } catch {
    return fallback;
  }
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

  const ai = getClient();
  if (!ai) return fallback;

  try {
    const prompt = `Create 7 essential pocket survival phrases for ${travelerCount > 1 ? `a group of ${travelerCount} travelers` : 'a traveler'} visiting ${destination.city}, ${destination.country} in ${destination.localLanguageName}.
Return ONLY a JSON array of objects:
[{"local":"...","romanization":"...","pronunciation":"simple phonetic guide","english":"...","category":"Basics|Food|Shopping|Essential"}]`;

    const res = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: { responseMimeType: 'application/json' },
    });
    const arr = JSON.parse(stripJsonFences(res.text || '[]'));
    if (Array.isArray(arr) && arr.length > 0) {
      return arr.slice(0, 8).map((p: Record<string, string>, idx: number) => ({
        id: `phrase-${idx + 1}`,
        local: p.local || '',
        romanization: p.romanization || '',
        pronunciation: p.pronunciation || '',
        english: p.english || '',
        category: p.category || 'Basics',
      }));
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export async function parseBrainDumpNotes(
  notes: string,
  destination: DestinationInfo,
  startDate: string
): Promise<ItineraryStop[]> {
  const trimmed = notes.trim();
  if (!trimmed) return [];

  const ai = getClient();
  if (!ai) {
    // Clean deterministic line-by-line fallback when no AI key is configured
    const lines = trimmed
      .split(/\r?\n/)
      .map((l) => l.replace(/^[-*•\d.)\s]+/, '').trim())
      .filter((l) => l.length > 2)
      .slice(0, 12);

    return lines.map((line, i) => ({
      id: `stop-${Date.now().toString(36)}-${i}`,
      date: '',
      time: 'Flexible',
      title: line.slice(0, 80),
      area: destination.city,
      category: 'other',
      notes: '',
      rainSafe: true,
      externalLinks: buildMapLinks(`${line} ${destination.city}`, destination.countryCode),
    }));
  }

  try {
    const prompt = `Extract travel itinerary stops / ideas from these rough notes for a trip to ${destination.city}, ${destination.country} starting ${startDate}.
Notes:
"""
${trimmed.slice(0, 4000)}
"""

Return ONLY a JSON array (max 15 items) where each object has:
{
  "date": "YYYY-MM-DD if a specific day/date is mentioned, otherwise empty string",
  "time": "HH:mm or Morning/Afternoon/Evening/Flexible",
  "title": "Short activity or place name",
  "area": "Neighborhood or district if known",
  "category": "food|sight|drink|transit|shop|stay|other",
  "notes": "Useful tip or note from input",
  "rainSafe": true or false (true for indoor restaurants, museums, covered markets, bars)
}`;

    const res = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: { responseMimeType: 'application/json' },
    });
    const items = JSON.parse(stripJsonFences(res.text || '[]'));
    if (!Array.isArray(items)) return [];

    return items.slice(0, 15).map((item: Record<string, unknown>, i: number) => {
      const title = String(item.title || 'Untitled Stop').trim();
      const area = String(item.area || destination.city).trim();
      return {
        id: `stop-${Date.now().toString(36)}-${i}`,
        date: typeof item.date === 'string' ? item.date : '',
        time: typeof item.time === 'string' ? item.time : 'Flexible',
        title,
        area,
        category: (['food', 'sight', 'drink', 'transit', 'shop', 'stay', 'other'].includes(
          String(item.category)
        )
          ? String(item.category)
          : 'other') as ItineraryStop['category'],
        notes: typeof item.notes === 'string' ? item.notes : '',
        rainSafe: Boolean(item.rainSafe),
        externalLinks: buildMapLinks(`${title} ${area} ${destination.city}`, destination.countryCode),
      };
    });
  } catch (err) {
    console.warn('Brain dump parse failed:', err);
    return [];
  }
}

export async function getPlaceKnowledge(
  title: string,
  area: string | undefined,
  destination: DestinationInfo
): Promise<string> {
  const ai = getClient();
  if (!ai) {
    return `${title} (${area || destination.city}) is on your ${destination.city} plan. Add a GEMINI_API_KEY environment variable on your Vercel deployment to unlock live AI cultural insights, local tips, and search-grounded recommendations for every stop.`;
  }

  try {
    const prompt = `Tell me about "${title}" in ${area ? `${area}, ` : ''}${destination.city}, ${destination.country}.
Write 2-3 concise, engaging paragraphs explaining what this place is, why locals or travelers love it, and 1 practical on-the-ground tip (best time to go, what to order, or nearby vibe). Avoid markdown headers.`;

    const res = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: { tools: [{ googleSearch: {} }] },
    });

    let text = res.text || 'No details found right now.';
    const chunks = res.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (Array.isArray(chunks)) {
      const urls = Array.from(
        new Set(
          chunks
            .map((c: { web?: { uri?: string } }) => c.web?.uri)
            .filter((u): u is string => Boolean(u))
        )
      ).slice(0, 3);
      if (urls.length > 0) {
        text += '\n\nSources:\n' + urls.map((u) => `- ${u}`).join('\n');
      }
    }
    return text;
  } catch {
    return `Could not reach the AI guide right now. Tap Google Maps to see live reviews and hours for ${title}.`;
  }
}

export async function translateToLocal(
  text: string,
  destination: DestinationInfo
): Promise<{ local: string; romanization: string; pronunciation: string; raw: string }> {
  const ai = getClient();
  if (!ai) {
    return {
      local: text,
      romanization: '',
      pronunciation: 'Add GEMINI_API_KEY on the server to enable live AI translation.',
      raw: `${text}\n(Configure GEMINI_API_KEY to enable live translation into ${destination.localLanguageName}.)`,
    };
  }

  try {
    const prompt = `Translate this traveler phrase into natural, polite ${destination.localLanguageName} (for ${destination.country}):
"${text}"

Return ONLY valid JSON:
{
  "local": "Native script translation",
  "romanization": "Standard romanization (or same text if Latin script)",
  "pronunciation": "Easy English phonetic pronunciation tip"
}`;

    const res = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: { responseMimeType: 'application/json' },
    });
    const parsed = JSON.parse(stripJsonFences(res.text || '{}'));
    const local = parsed.local || text;
    const romanization = parsed.romanization || '';
    const pronunciation = parsed.pronunciation || '';
    return {
      local,
      romanization,
      pronunciation,
      raw: [local, romanization, pronunciation].filter(Boolean).join('\n'),
    };
  } catch {
    return {
      local: text,
      romanization: '',
      pronunciation: 'Translation temporarily unavailable.',
      raw: 'Translation temporarily unavailable.',
    };
  }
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
  const ai = getClient();
  if (!ai) {
    return `I'm your ${context.destination.city} pocket guide! Once GEMINI_API_KEY is configured on your server, I can answer live questions using your ${context.tripTitle} itinerary, stay location, and dietary notes.`;
  }

  try {
    const prompt = `You are a sharp, friendly, concise local travel companion for "${context.tripTitle}" in ${context.destination.city}, ${context.destination.country}.
Keep answers practical and phone-readable (short paragraphs or crisp bullet points).

TRIP CONTEXT:
- Base Stay: ${context.staySummary || 'Not specified'}
- Dietary / Allergies: ${context.allergySummary || 'None noted'}
- Rough Plan:
${context.itinerarySummary || 'Flexible / open schedule'}

USER QUESTION: ${question}`;

    const res = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: { tools: [{ googleSearch: {} }] },
    });

    return res.text || 'I had trouble answering that—try rephrasing!';
  } catch {
    return 'AI Guide is temporarily busy. Please try again in a moment.';
  }
}
