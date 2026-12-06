export type ThemePreset = 'neobrutalist' | 'glass' | 'postcard' | 'midnight';
export type ColorMode = 'light' | 'dark';

export type ModuleKey =
  | 'itinerary'
  | 'map'
  | 'cards'
  | 'language'
  | 'logistics'
  | 'budget';

export type TabKey = 'home' | ModuleKey;

export interface DestinationInfo {
  city: string;
  country: string;
  countryCode: string; // ISO-2 e.g. "KR", "JP", "PT", "GB"
  lat: number;
  lng: number;
  timezone: string; // IANA e.g. "Asia/Seoul"
  localLanguageCode: string; // BCP-47 e.g. "ko-KR", "ja-JP", "pt-PT"
  localLanguageName: string; // e.g. "Korean", "Japanese"
  localCurrency: string; // ISO-4217 e.g. "KRW", "JPY", "EUR"
  emergencyNumbers: {
    police: string;
    ambulance: string;
    fire: string;
    general?: string;
  };
}

export interface Traveler {
  id: string;
  name: string;
}

export interface InfoCard {
  id: string;
  type: 'taxi' | 'allergy' | 'dietary' | 'emergency' | 'wifi' | 'custom';
  title: string;
  subtitle?: string;
  icon: string; // emoji or short glyph
  accent: 'lime' | 'pink' | 'blue' | 'yellow' | 'red';
  pinnedToHome: boolean;
  localLanguageLabel?: string;
  localHeadline?: string;
  localBody: string;
  localBullets?: string[];
  localChecklistTitle?: string;
  localChecklist?: string[];
  englishHeadline?: string;
  englishBody?: string;
  englishBullets?: string[];
  englishChecklistTitle?: string;
  englishChecklist?: string[];
  disclaimer?: string;
}

export interface ExternalLink {
  label: string;
  url: string;
}

export interface ItineraryStop {
  id: string;
  date?: string; // YYYY-MM-DD, omit or empty => "Flexible / Ideas"
  time?: string; // e.g. "10:30" or "Evening"
  title: string;
  area?: string;
  address?: string;
  category:
    | 'activity'
    | 'food'
    | 'sight'
    | 'nature'
    | 'relax'
    | 'entertainment'
    | 'shop'
    | 'transit'
    | 'stay'
    | 'drink'
    | 'other';
  notes?: string;
  rainSafe: boolean;
  lat?: number;
  lng?: number;
  externalLinks?: ExternalLink[];
  cachedAiBlurb?: string;
}

export interface StayInfo {
  id: string;
  name: string;
  address: string;
  localAddress?: string;
  neighborhood?: string;
  checkIn?: string;
  checkOut?: string;
  doorCode?: string;
  wifiName?: string;
  wifiPassword?: string;
  bookingUrl?: string;
  notes?: string;
  lat?: number;
  lng?: number;
}

export interface FlightInfo {
  id: string;
  travelerLabel: string; // e.g. "Group A", "Alex"
  airline: string;
  flightNumber: string; // e.g. "KE402"
  originCode: string; // e.g. "SYD"
  originCity: string;
  destCode: string; // e.g. "ICN"
  destCity: string;
  depDate: string; // YYYY-MM-DD
  depTime: string; // HH:mm
  arrDate: string;
  arrTime: string;
  terminal?: string;
  gate?: string;
  arrTerminal?: string;
  arrGate?: string;
  status?: string;
  statusNote?: string;
  lastCheckedAt?: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  category: 'before' | 'packing' | 'arrival';
  done: boolean;
}

export interface PhraseItem {
  id: string;
  local: string;
  romanization?: string;
  pronunciation?: string;
  english: string;
  category?: string;
}

export interface ExpenseItem {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  paidBy: string; // traveler name
  amount: number; // stored in trip.homeCurrency
  originalAmount?: number;
  originalCurrency?: string;
  splitAmong: string[]; // traveler names
  isSettlement?: boolean;
  notes?: string;
}

export interface EnabledModules {
  itinerary: boolean;
  map: boolean;
  cards: boolean;
  language: boolean;
  logistics: boolean;
  budget: boolean;
  aiGuide: boolean;
}

export interface Trip {
  id: string;
  slug: string;
  shortCode: string; // 6-char unambiguous lookup code e.g. "K7M9P2"
  title: string;
  subtitle?: string;
  theme: ThemePreset;
  defaultMode: ColorMode;
  passcodeHash?: string; // server-side only; stripped from public responses
  hasPasscode?: boolean; // client flag
  allowGroupEdits: boolean;
  createdAt: string;
  updatedAt: string;

  destination: DestinationInfo;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  homeCurrency: string; // e.g. "AUD", "USD", "GBP", "EUR"
  travelers: Traveler[];
  enabledModules: EnabledModules;

  customMapEmbedUrl?: string;
  customMapShareUrl?: string;

  infoCards: InfoCard[];
  itinerary: ItineraryStop[];
  stays: StayInfo[];
  flights: FlightInfo[];
  checklist: ChecklistItem[];
  phrases: PhraseItem[];
  expenses: ExpenseItem[];
}

/** Client-safe trip payload without passcodeHash */
export type PublicTrip = Omit<Trip, 'passcodeHash'> & {
  hasPasscode: boolean;
};

export interface WeatherDay {
  date: string;
  isoDate: string;
  dayLabel: string;
  conditions: string;
  weatherCode: number;
  high: number;
  low: number;
  rainProb: number;
  precipMm: number;
  windKmh: number;
  sunrise: string;
  sunset: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}
