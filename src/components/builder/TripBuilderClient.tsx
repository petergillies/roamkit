'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Loader2,
  Lock,
  MapPin,
  Palette,
  Plus,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { EnabledModules, ThemePreset } from '@/lib/types';
import { OTHER_CURRENCIES, POPULAR_CURRENCIES } from '@/lib/currencies';
import SmartAddressInput from '@/components/shared/SmartAddressInput';

interface GeoChoice {
  city: string;
  region?: string;
  country: string;
  countryCode: string;
  lat: number;
  lng: number;
  timezone: string;
  localLanguageCode: string;
  localLanguageName: string;
  localCurrency: string;
}

const QUICK_DESTINATIONS: GeoChoice[] = [
  { city: 'Tokyo', country: 'Japan', countryCode: 'JP', lat: 35.6762, lng: 139.6503, timezone: 'Asia/Tokyo', localLanguageCode: 'ja-JP', localLanguageName: 'Japanese', localCurrency: 'JPY' },
  { city: 'Seoul', country: 'South Korea', countryCode: 'KR', lat: 37.5665, lng: 126.978, timezone: 'Asia/Seoul', localLanguageCode: 'ko-KR', localLanguageName: 'Korean', localCurrency: 'KRW' },
  { city: 'Lisbon', country: 'Portugal', countryCode: 'PT', lat: 38.7223, lng: -9.1393, timezone: 'Europe/Lisbon', localLanguageCode: 'pt-PT', localLanguageName: 'Portuguese', localCurrency: 'EUR' },
  { city: 'Bangkok', country: 'Thailand', countryCode: 'TH', lat: 13.7563, lng: 100.5018, timezone: 'Asia/Bangkok', localLanguageCode: 'th-TH', localLanguageName: 'Thai', localCurrency: 'THB' },
  { city: 'Rome', country: 'Italy', countryCode: 'IT', lat: 41.9028, lng: 12.4964, timezone: 'Europe/Rome', localLanguageCode: 'it-IT', localLanguageName: 'Italian', localCurrency: 'EUR' },
];

const COMMON_ALLERGIES = [
  'Crustaceans / Shellfish',
  'Peanuts',
  'Tree Nuts',
  'Gluten / Coeliac',
  'Dairy',
  'Vegetarian',
];

const TRIP_VIBES = [
  'Street Food & Markets',
  'Local Bars & Nightlife',
  'Coffee & Cafes',
  'History & Culture',
  'Hidden Gems',
  'Art & Architecture',
  'Shopping & Vinyl',
  'Nature & Scenic Walks',
];


const THEME_OPTIONS: { id: ThemePreset; name: string; vibe: string; bg: string; accent: string }[] = [
  { id: 'neobrutalist', name: 'Neobrutalist', vibe: 'Bold borders, sticker badges', bg: '#f2f1ec', accent: '#A3E635' },
  { id: 'glass', name: 'Clean Glass', vibe: 'Frosted slate & crisp blues', bg: '#edf2f7', accent: '#2563EB' },
  { id: 'postcard', name: 'Postcard', vibe: 'Warm archival serif journal', bg: '#f7f1e3', accent: '#C2410C' },
  { id: 'midnight', name: 'Midnight', vibe: 'High-contrast dark explorer', bg: '#0b0d11', accent: '#FBBF24' },
];

export default function TripBuilderClient() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: Basics
  const [title, setTitle] = useState('');
  const [destQuery, setDestQuery] = useState('');
  const [geoResults, setGeoResults] = useState<GeoChoice[]>([]);
  const [searchingGeo, setSearchingGeo] = useState(false);
  const [destination, setDestination] = useState<GeoChoice>(QUICK_DESTINATIONS[0]);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().slice(0, 10);
  });
  const [endDate, setEndDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 35);
    return d.toISOString().slice(0, 10);
  });
  const [homeCurrency, setHomeCurrency] = useState('AUD');
  const [travelers, setTravelers] = useState<string[]>(['Alex', 'Sam']);
  const [travelerInput, setTravelerInput] = useState('');

  // Step 2: Stay, Safety Cards & Modules
  const [stayName, setStayName] = useState('');
  const [stayAddress, setStayAddress] = useState('');
  const [stayLat, setStayLat] = useState<number | undefined>(undefined);
  const [stayLng, setStayLng] = useState<number | undefined>(undefined);
  const [stayBookingUrl, setStayBookingUrl] = useState('');
  const [allergies, setAllergies] = useState<string[]>([]);
  const [customAllergy, setCustomAllergy] = useState('');
  const [enabledModules, setEnabledModules] = useState<EnabledModules>({
    itinerary: true,
    map: true,
    cards: true,
    language: true,
    logistics: true,
    budget: true,
    aiGuide: true,
  });

  // Step 3: Vibes, Pace & Rough Notes
  const [vibes, setVibes] = useState<string[]>(['Street Food & Markets', 'Hidden Gems']);
  const [pace, setPace] = useState<'relaxed' | 'balanced' | 'packed'>('balanced');
  const [autoGenerateItinerary, setAutoGenerateItinerary] = useState(true);
  const [brainDump, setBrainDump] = useState('');

  // Step 4: Theme & Passcode
  const [theme, setTheme] = useState<ThemePreset>('neobrutalist');
  const [passcode, setPasscode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Sync live theme preview onto page root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-mode', theme === 'midnight' ? 'dark' : 'light');
  }, [theme]);

  // Debounced destination search
  useEffect(() => {
    if (destQuery.trim().length < 2) {
      setGeoResults([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      setSearchingGeo(true);
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(destQuery.trim())}`);
        const data = await res.json();
        setGeoResults(Array.isArray(data.results) ? data.results : []);
      } catch {
        setGeoResults([]);
      } finally {
        setSearchingGeo(false);
      }
    }, 240);

    return () => clearTimeout(timer);
  }, [destQuery]);

  const selectDestination = (choice: GeoChoice) => {
    setDestination(choice);
    setDestQuery('');
    setGeoResults([]);
    const isEng = choice.localLanguageCode.startsWith('en');
    setEnabledModules((prev) => ({ ...prev, language: !isEng }));
  };

  // Auto-commit any typed-but-unclicked inputs when advancing steps so nothing is silently lost
  const commitPendingInputs = async (): Promise<{
    resolvedDest: GeoChoice;
    resolvedTravelers: string[];
    resolvedAllergies: string[];
  }> => {
    let resolvedDest = destination;
    if (destQuery.trim().length >= 2) {
      if (geoResults[0]) {
        resolvedDest = geoResults[0];
        selectDestination(geoResults[0]);
      } else {
        try {
          const res = await fetch(`/api/geocode?q=${encodeURIComponent(destQuery.trim())}`);
          const data = await res.json();
          if (data.results?.[0]) {
            resolvedDest = data.results[0];
            selectDestination(data.results[0]);
          }
        } catch {
          // keep current destination
        }
      }
    }

    let resolvedTravelers = travelers;
    if (travelerInput.trim()) {
      const additions = travelerInput
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s && !travelers.includes(s));
      if (additions.length > 0) {
        resolvedTravelers = [...travelers, ...additions];
        setTravelers(resolvedTravelers);
        setEnabledModules((prev) => ({ ...prev, budget: resolvedTravelers.length > 1 }));
      }
      setTravelerInput('');
    }

    let resolvedAllergies = allergies;
    if (customAllergy.trim()) {
      const clean = customAllergy.trim();
      if (!allergies.includes(clean)) {
        resolvedAllergies = [...allergies, clean];
        setAllergies(resolvedAllergies);
      }
      setCustomAllergy('');
    }

    return { resolvedDest, resolvedTravelers, resolvedAllergies };
  };

  const handleNextStep = async () => {
    await commitPendingInputs();
    setStep((s) => Math.min(4, s + 1) as 1 | 2 | 3 | 4);
  };

  const addTraveler = () => {
    const additions = travelerInput
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s && !travelers.includes(s));
    if (additions.length > 0) {
      const next = [...travelers, ...additions];
      setTravelers(next);
      setEnabledModules((prev) => ({ ...prev, budget: next.length > 1 }));
    }
    setTravelerInput('');
  };

  const removeTraveler = (name: string) => {
    const next = travelers.filter((t) => t !== name);
    setTravelers(next);
    setEnabledModules((prev) => ({ ...prev, budget: next.length > 1 }));
  };

  const toggleAllergy = (name: string) => {
    setAllergies((prev) =>
      prev.includes(name) ? prev.filter((a) => a !== name) : [...prev, name]
    );
  };

  const toggleVibe = (v: string) => {
    setVibes((prev) => (prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v]));
  };

  const addCustomAllergy = () => {
    const clean = customAllergy.trim();
    if (!clean) return;
    if (!allergies.includes(clean)) setAllergies((prev) => [...prev, clean]);
    setCustomAllergy('');
  };

  const handleMint = async () => {
    if (submitting) return;
    setSubmitting(true);
    setErrorMsg('');
    try {
      const { resolvedDest, resolvedTravelers, resolvedAllergies } = await commitPendingInputs();

      const res = await fetch('/api/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim() || `${resolvedDest.city} Trip`,
          destination: resolvedDest,
          startDate,
          endDate,
          homeCurrency,
          travelers: resolvedTravelers.length > 0 ? resolvedTravelers : ['Me'],
          stayName,
          stayAddress,
          stayLat,
          stayLng,
          stayBookingUrl,
          allergies: resolvedAllergies,
          enabledModules,
          vibes,
          pace,
          autoGenerateItinerary,
          brainDump,
          theme,
          passcode,
        }),
      });
      const rawText = await res.text();
      let data: { trip?: { slug?: string }; error?: string } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        setErrorMsg(`Server returned HTTP ${res.status}: ${rawText.slice(0, 140)}`);
        setSubmitting(false);
        return;
      }
      if (!res.ok || !data.trip?.slug) {
        setErrorMsg(data.error || `Could not create trip (HTTP ${res.status}).`);
        setSubmitting(false);
        return;
      }
      router.push(`/t/${data.trip.slug}?created=1`);
    } catch (err) {
      console.error('Mint trip error:', err);
      setErrorMsg(
        err instanceof Error ? `Error creating trip: ${err.message}` : 'Network error creating trip.'
      );
      setSubmitting(false);
    }
  };

  const previewTitle = title.trim() || `${destination.city} Trip`;

  return (
    <div className="pt-page">
      <div className="pt-container">
        <header className="pt-topbar">
          <Link href="/" className="pt-brand">
            <span className="pt-brand-badge">
              <Compass size={18} strokeWidth={2.8} />
            </span>
            <span>RoamKit</span>
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {[1, 2, 3, 4].map((s) => (
              <button
                key={s}
                type="button"
                onClick={async () => {
                  await commitPendingInputs();
                  setStep(s as 1 | 2 | 3 | 4);
                }}
                className={`pt-btn ${step === s ? 'pt-btn-primary' : ''}`}
                style={{ padding: '7px 11px', fontSize: 11 }}
              >
                {s}
              </button>
            ))}
          </div>
        </header>

        <div className="pt-builder-layout">
          {/* Left: Step Form */}
          <div className="pt-card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
            {step === 1 && (
              <>
                <div>
                  <span className="pt-pill" style={{ marginBottom: 8 }}>Step 1 of 4 • Basics</span>
                  <h1 className="pt-heading" style={{ fontSize: 28 }}>
                    Where are you heading?
                  </h1>
                  <p style={{ margin: '6px 0 0', fontSize: 13.5, color: 'var(--text-secondary)' }}>
                    We automatically wire up local weather, timezone, emergency numbers, currency, and region-smart map links.
                  </p>
                </div>

                <div>
                  <label className="pt-label">Trip Name</label>
                  <input
                    className="pt-input"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={`e.g. ${destination.city} Getaway, Summer Road Trip`}
                  />
                </div>

                <div>
                  <label className="pt-label">Destination City (Search &amp; Pick)</label>
                  <div style={{ position: 'relative' }}>
                    <Search size={16} style={{ position: 'absolute', left: 12, top: 14, color: 'var(--text-muted)' }} />
                    <input
                      className="pt-input"
                      style={{ paddingLeft: 38 }}
                      value={destQuery}
                      onChange={(e) => setDestQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && geoResults[0]) {
                          e.preventDefault();
                          selectDestination(geoResults[0]);
                        }
                      }}
                      placeholder="Type any city worldwide (e.g. Kyoto, Barcelona, Hanoi)..."
                    />
                  </div>

                  {searchingGeo && (
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginTop: 6 }}>
                      Searching destinations...
                    </div>
                  )}

                  {geoResults.length > 0 && (
                    <div
                      className="pt-card"
                      style={{ marginTop: 8, padding: 6, display: 'flex', flexDirection: 'column', gap: 4 }}
                    >
                      {geoResults.map((r, idx) => (
                        <button
                          key={`${r.city}-${idx}`}
                          type="button"
                          onClick={() => selectDestination(r)}
                          style={{
                            border: 'none',
                            background: idx === 0 ? 'var(--bg-subtle)' : 'transparent',
                            textAlign: 'left',
                            padding: '9px 10px',
                            borderRadius: 8,
                            color: 'var(--text-primary)',
                            fontSize: 13,
                            fontWeight: 700,
                            display: 'flex',
                            justifyContent: 'space-between',
                          }}
                        >
                          <span>
                            {r.city}
                            {r.region ? `, ${r.region}` : ''} — {r.country}
                          </span>
                          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            {r.localLanguageName} • {r.localCurrency}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Selected Destination Summary */}
                  <div
                    style={{
                      marginTop: 10,
                      padding: '10px 12px',
                      borderRadius: 10,
                      background: 'var(--bg-subtle)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      flexWrap: 'wrap',
                    }}
                  >
                    <span style={{ fontSize: 13, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <MapPin size={14} color="var(--accent-pink)" />
                      Selected: {destination.city}, {destination.country}
                    </span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>
                      {destination.localLanguageName} • {destination.localCurrency} • {destination.timezone}
                    </span>
                  </div>

                  {/* Quick Picks */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                    {QUICK_DESTINATIONS.map((d) => (
                      <button
                        key={d.city}
                        type="button"
                        onClick={() => selectDestination(d)}
                        className="pt-pill"
                        style={{
                          cursor: 'pointer',
                          background: destination.city === d.city ? 'var(--accent-lime)' : undefined,
                          color: destination.city === d.city ? '#111111' : undefined,
                        }}
                      >
                        {d.city}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 0.8fr', gap: 10 }}>
                  <div>
                    <label className="pt-label">Start Date</label>
                    <input type="date" className="pt-input" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                  </div>
                  <div>
                    <label className="pt-label">End Date</label>
                    <input type="date" className="pt-input" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                  </div>
                  <div>
                    <label className="pt-label">Home Currency</label>
                    <select className="pt-select" value={homeCurrency} onChange={(e) => setHomeCurrency(e.target.value)}>
                      <optgroup label="Most Common">
                        {POPULAR_CURRENCIES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.code} — {c.name}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="All Currencies">
                        {OTHER_CURRENCIES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.code} — {c.name}
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="pt-label">
                    <Users size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                    Who&apos;s Going? (1 for solo, or add crew names for Spend &amp; Who Pays?)
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                    {travelers.map((t) => (
                      <span key={t} className="pt-pill" style={{ background: 'var(--accent-blue)', color: 'var(--text-on-accent)' }}>
                        {t}
                        <button
                          type="button"
                          onClick={() => removeTraveler(t)}
                          style={{ border: 'none', background: 'none', color: 'inherit', padding: 0, display: 'inline-flex' }}
                          aria-label={`Remove ${t}`}
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      className="pt-input"
                      value={travelerInput}
                      onChange={(e) => setTravelerInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addTraveler();
                        }
                      }}
                      placeholder="Add traveler name (or comma-separated)..."
                    />
                    <button type="button" onClick={addTraveler} className="pt-btn pt-btn-lime">
                      <Plus size={15} /> Add
                    </button>
                  </div>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div>
                  <span className="pt-pill" style={{ marginBottom: 8 }}>Step 2 of 4 • Key Cards &amp; Modules</span>
                  <h1 className="pt-heading" style={{ fontSize: 28 }}>
                    Stay, Safety Cards &amp; Tools
                  </h1>
                  <p style={{ margin: '6px 0 0', fontSize: 13.5, color: 'var(--text-secondary)' }}>
                    We auto-build high-contrast bilingual Taxi &amp; Allergy cards in {destination.localLanguageName}.
                  </p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label className="pt-label">Accommodation Name (Optional)</label>
                    <input
                      className="pt-input"
                      value={stayName}
                      onChange={(e) => setStayName(e.target.value)}
                      placeholder="e.g. Shinjuku Granbell / Airbnb"
                    />
                  </div>
                  <div>
                    <label className="pt-label">Booking Link (Optional)</label>
                    <input
                      className="pt-input"
                      value={stayBookingUrl}
                      onChange={(e) => setStayBookingUrl(e.target.value)}
                      placeholder="https://airbnb.com/..."
                    />
                  </div>
                </div>

                <div>
                  <label className="pt-label">Accommodation Address (Auto-suggests Full Address &amp; Pins on Map)</label>
                  <SmartAddressInput
                    value={stayAddress}
                    onChange={(val) => {
                      setStayAddress(val);
                      setStayLat(undefined);
                      setStayLng(undefined);
                    }}
                    onSelect={(item) => {
                      setStayAddress(item.fullAddress);
                      setStayLat(item.lat);
                      setStayLng(item.lng);
                      if (!stayName.trim() && item.name) setStayName(item.name);
                    }}
                    biasLat={destination.lat}
                    biasLng={destination.lng}
                    biasCity={destination.city}
                    biasCountry={destination.country}
                    biasCountryCode={destination.countryCode}
                    placeholder={`Search hotel, resort, or street in ${destination.city}...`}
                    verified={stayLat !== undefined && stayLng !== undefined}
                    externalSearchQuery={stayName}
                  />
                </div>

                <div>
                  <label className="pt-label">Allergies / Dietary Cards to Generate</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                    {COMMON_ALLERGIES.map((a) => {
                      const active = allergies.includes(a);
                      return (
                        <button
                          key={a}
                          type="button"
                          onClick={() => toggleAllergy(a)}
                          className={`pt-btn ${active ? 'pt-btn-pink' : ''}`}
                          style={{ padding: '7px 11px', fontSize: 11 }}
                        >
                          {active ? '✓ ' : '+ '}
                          {a}
                        </button>
                      );
                    })}
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      className="pt-input"
                      value={customAllergy}
                      onChange={(e) => setCustomAllergy(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addCustomAllergy();
                        }
                      }}
                      placeholder="Add another allergy or dietary note..."
                    />
                    <button type="button" onClick={addCustomAllergy} className="pt-btn">
                      Add
                    </button>
                  </div>
                </div>

                <div>
                  <label className="pt-label">Tabs Included in Your Trip App (all ON by default — tap to toggle)</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    {(
                      [
                        ['itinerary', 'Plan (Itinerary)'],
                        ['map', 'Pin Map'],
                        ['cards', 'Show-to-Local Cards'],
                        ['language', `${destination.localLanguageName} & AI Guide`],
                        ['logistics', 'Stays & Checklist'],
                        ['budget', 'Group Spend Wheel'],
                      ] as [keyof EnabledModules, string][]
                    ).map(([key, label]) => {
                      const on = enabledModules[key];
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() =>
                            setEnabledModules((prev) => ({ ...prev, [key]: !prev[key] }))
                          }
                          className={`pt-btn ${on ? 'pt-btn-blue' : ''}`}
                          style={{
                            padding: '9px 10px',
                            fontSize: 11,
                            justifyContent: 'space-between',
                            opacity: on ? 1 : 0.62,
                          }}
                        >
                          <span style={{ textAlign: 'left' }}>{label}</span>
                          <span
                            style={{
                              fontSize: 9,
                              fontWeight: 900,
                              padding: '2px 6px',
                              borderRadius: 6,
                              background: on ? '#111111' : 'var(--bg-subtle)',
                              color: on ? '#A3E635' : 'var(--text-muted)',
                            }}
                          >
                            {on ? 'ON' : 'OFF'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <div>
                  <span className="pt-pill" style={{ marginBottom: 8 }}>Step 3 of 4 • Rough Itinerary Prep</span>
                  <h1 className="pt-heading" style={{ fontSize: 28 }}>
                    Shape Your Starter Plan
                  </h1>
                  <p style={{ margin: '6px 0 0', fontSize: 13.5, color: 'var(--text-secondary)' }}>
                    Pick your trip vibes and paste any must-dos or rough notes—RoamKit will pre-populate a day-by-day rough itinerary (with rain-safe tags &amp; map pins) that you can freely edit later.
                  </p>
                </div>

                {/* Auto-generate toggle */}
                <label
                  className="pt-card"
                  style={{
                    padding: 14,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    cursor: 'pointer',
                    background: autoGenerateItinerary ? 'var(--bg-subtle)' : 'var(--bg-surface)',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={autoGenerateItinerary}
                    onChange={(e) => setAutoGenerateItinerary(e.target.checked)}
                    style={{ width: 18, height: 18 }}
                  />
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 900 }}>
                      ✨ Auto-populate a rough starter itinerary &amp; map pins
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                      Generates real stops in {destination.city} matching your vibes, dates, and notes below.
                    </div>
                  </div>
                </label>

                <div>
                  <label className="pt-label">Trip Vibes &amp; Interests</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {TRIP_VIBES.map((v) => {
                      const active = vibes.includes(v);
                      return (
                        <button
                          key={v}
                          type="button"
                          onClick={() => toggleVibe(v)}
                          className={`pt-btn ${active ? 'pt-btn-lime' : ''}`}
                          style={{ padding: '7px 11px', fontSize: 11 }}
                        >
                          {active ? '✓ ' : '+ '}
                          {v}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="pt-label">Pace</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                    {(['relaxed', 'balanced', 'packed'] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPace(p)}
                        className={`pt-btn ${pace === p ? 'pt-btn-blue' : ''}`}
                        style={{ padding: '9px 10px', fontSize: 11 }}
                      >
                        {p === 'relaxed' ? '🐢 Relaxed' : p === 'balanced' ? '⚖️ Balanced' : '⚡ Packed'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="pt-label">Tell AI What Kind of Trip You Want (Prompt, Holidays, Car/Day Trips, Must-Dos)</label>
                  <textarea
                    className="pt-textarea"
                    rows={5}
                    value={brainDump}
                    onChange={(e) => setBrainDump(e.target.value)}
                    placeholder={`Write naturally or paste a list:\n"I want to travel like a local, not touristy. What local holidays occur while I'm visiting and how should we celebrate? Throw in some beach day trips — note I will have a car."`}
                  />
                </div>
              </>
            )}

            {step === 4 && (
              <>
                <div>
                  <span className="pt-pill" style={{ marginBottom: 8 }}>Step 4 of 4 · Theme &amp; Launch</span>
                  <h1 className="pt-heading" style={{ fontSize: 28 }}>
                    Choose a Theme &amp; Finish
                  </h1>
                  <p style={{ margin: '6px 0 0', fontSize: 13.5, color: 'var(--text-secondary)' }}>
                    Pick a style you like (you can switch anytime) and add an optional passcode for extra privacy.
                  </p>
                </div>

                <div>
                  <label className="pt-label">
                    <Palette size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                    Theme Preset
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    {THEME_OPTIONS.map((opt) => {
                      const active = theme === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setTheme(opt.id)}
                          className="pt-card interactive"
                          style={{
                            padding: 14,
                            textAlign: 'left',
                            borderWidth: active ? 3 : undefined,
                            borderColor: active ? opt.accent : undefined,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                            <span style={{ fontSize: 14, fontWeight: 900 }}>{opt.name}</span>
                            <span
                              style={{
                                width: 18,
                                height: 18,
                                borderRadius: 999,
                                background: opt.accent,
                                border: '2px solid #111',
                              }}
                            />
                          </div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>
                            {opt.vibe}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="pt-label">
                    <Lock size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                    Optional Group Passcode (e.g. a funny inside joke)
                  </label>
                  <input
                    className="pt-input"
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="Leave blank for open share link"
                  />
                </div>

                {errorMsg && (
                  <div style={{ color: '#dc2626', fontSize: 13, fontWeight: 800 }}>{errorMsg}</div>
                )}
              </>
            )}

            {/* Step Navigation Footer */}
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, paddingTop: 8, borderTop: '1.5px solid var(--border-subtle)' }}>
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
                  className="pt-btn"
                >
                  <ArrowLeft size={14} /> Back
                </button>
              ) : (
                <Link href="/" className="pt-btn">
                  <ArrowLeft size={14} /> Home
                </Link>
              )}

              {step < 4 ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="pt-btn pt-btn-primary"
                >
                  Continue <ArrowRight size={14} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleMint}
                  disabled={submitting}
                  className="pt-btn pt-btn-primary"
                  style={{ padding: '12px 22px' }}
                >
                  {submitting ? (
                    <>
                      <Loader2 size={15} className="pt-spin" /> Building Plan &amp; Cards...
                    </>
                  ) : (
                    <>
                      <Sparkles size={15} /> Create RoamKit App
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Right: Live Phone Preview */}
          <aside className="pt-phone-preview" aria-label="Live phone preview">
            <div className="pt-phone-header">
              <div style={{ minWidth: 0 }}>
                <div
                  className="pt-heading"
                  style={{ fontSize: 15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                >
                  {previewTitle}
                </div>
                <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginTop: 2 }}>
                  {destination.city} · {destination.countryCode}
                </div>
              </div>
              <span className="pt-pill">{theme}</span>
            </div>

            <div className="pt-phone-body">
              <div className="pt-phone-stat" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px' }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.08em' }}>
                    LIVE PREVIEW
                  </div>
                  <div className="pt-heading" style={{ fontSize: 17, marginTop: 2 }}>
                    {destination.city}
                  </div>
                  <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', marginTop: 3 }}>
                    {startDate} → {endDate}
                  </div>
                </div>
                <div
                  style={{
                    padding: '8px 10px',
                    borderRadius: 10,
                    background: 'var(--accent-primary)',
                    color: 'var(--text-on-accent)',
                    textAlign: 'center',
                    flexShrink: 0,
                  }}
                >
                  <div style={{ fontSize: 16, fontWeight: 900, lineHeight: 1 }}>
                    {Math.max(1, Object.values(enabledModules).filter(Boolean).length)}
                  </div>
                  <div style={{ fontSize: 8, fontWeight: 800, marginTop: 2, letterSpacing: '0.06em' }}>TOOLS</div>
                </div>
              </div>

              <div className="pt-phone-stats">
                <div className="pt-phone-stat">
                  <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    Base Stay
                  </span>
                  <span style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {stayName || destination.city}
                  </span>
                </div>
                <div className="pt-phone-stat">
                  <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    {allergies.length > 0 ? 'Dietary Note' : 'Local Info'}
                  </span>
                  <span style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {allergies[0] ? allergies[0].split('/')[0].trim() : destination.localLanguageName}
                  </span>
                </div>
              </div>

              <div className="pt-phone-stat" style={{ padding: '12px 14px', gap: 8 }}>
                <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                  {autoGenerateItinerary ? `Starter Plan · ${pace}` : 'Custom Plan'}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  {(vibes.length > 0 ? vibes.slice(0, 3) : ['Flexible Stops']).map((v) => (
                    <span key={v} className="pt-pill">{v.split('&')[0].trim()}</span>
                  ))}
                </div>
              </div>

              <div className="pt-phone-stat" style={{ padding: '12px 14px', gap: 8 }}>
                <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                  Included Sections
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  {enabledModules.itinerary && <span className="pt-pill">Plan</span>}
                  {enabledModules.map && <span className="pt-pill">Map</span>}
                  {enabledModules.cards && <span className="pt-pill">Cards</span>}
                  {enabledModules.language && <span className="pt-pill">{destination.localLanguageName}</span>}
                  {enabledModules.logistics && <span className="pt-pill">Stay</span>}
                  {enabledModules.budget && <span className="pt-pill">Spend ({travelers.length})</span>}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
