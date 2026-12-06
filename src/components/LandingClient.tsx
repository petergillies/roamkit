'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Compass,
  CreditCard,
  Dices,
  Globe,
  KeyRound,
  Lock,
  MapPin,
  Sparkles,
  Trash2,
  Umbrella,
  WifiOff,
} from 'lucide-react';
import { PublicTrip, ThemePreset } from '@/lib/types';

interface LandingClientProps {
  showcaseTrips: PublicTrip[];
}

interface LocalSavedTrip {
  slug: string;
  shortCode: string;
  title: string;
  city: string;
  theme: ThemePreset;
}

const PREVIEW_THEMES: { id: ThemePreset; label: string; dot: string }[] = [
  { id: 'neobrutalist', label: 'Neobrutalist', dot: '#A3E635' },
  { id: 'glass', label: 'Clean Glass', dot: '#2563EB' },
  { id: 'postcard', label: 'Postcard', dot: '#C2410C' },
  { id: 'midnight', label: 'Midnight', dot: '#FBBF24' },
];

export default function LandingClient({ showcaseTrips }: LandingClientProps) {
  const router = useRouter();
  const [previewTheme, setPreviewTheme] = useState<ThemePreset>('neobrutalist');
  const [codeInput, setCodeInput] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [myTrips, setMyTrips] = useState<LocalSavedTrip[]>([]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', previewTheme);
    document.documentElement.setAttribute('data-mode', previewTheme === 'midnight' ? 'dark' : 'light');
  }, [previewTheme]);

  // Load private on-device recent trips (stored ONLY in this browser's localStorage)
  useEffect(() => {
    try {
      const raw = localStorage.getItem('rk_recent_trips');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setMyTrips(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleOpenByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = codeInput.trim();
    if (!cleaned || lookupLoading) return;
    setLookupLoading(true);
    setLookupError('');
    try {
      const res = await fetch(`/api/trips/lookup?code=${encodeURIComponent(cleaned)}`);
      const data = await res.json();
      if (!res.ok || !data.slug) {
        setLookupError(data.error || 'No trip found for that code.');
        return;
      }
      router.push(`/t/${data.slug}`);
    } catch {
      setLookupError('Could not look up that code. Please try again.');
    } finally {
      setLookupLoading(false);
    }
  };

  const removeLocalTrip = (slug: string) => {
    const next = myTrips.filter((t) => t.slug !== slug);
    setMyTrips(next);
    try {
      localStorage.setItem('rk_recent_trips', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  return (
    <div className="pt-page">
      <div className="pt-container">
        {/* Top Bar */}
        <header className="pt-topbar">
          <div className="pt-brand">
            <span className="pt-brand-badge">
              <Compass size={18} strokeWidth={2.8} />
            </span>
            <span>RoamKit</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Link href="/t/seoul-demo" className="pt-btn">
              Sample Demo
            </Link>
            <Link href="/new" className="pt-btn pt-btn-primary">
              Create Trip <ArrowRight size={14} />
            </Link>
          </div>
        </header>

        {/* Hero Section */}
        <section className="pt-hero-grid">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <h1 className="pt-heading" style={{ fontSize: 'clamp(36px, 5vw, 54px)', lineHeight: 1.02 }}>
              One bespoke travel kit for every trip you take.
            </h1>

            <p
              style={{
                margin: 0,
                fontSize: 16.5,
                lineHeight: 1.6,
                color: 'var(--text-secondary)',
                maxWidth: 540,
                fontWeight: 500,
              }}
            >
              Punch in your destination, stay address, dietary needs, and trip prompt—no accounts, no spreadsheets. RoamKit mints a private, unlisted mobile app with a 6-character short code, QR code, optional passcode, rough itinerary, pin map, bilingual cards, and group spend wheel.
            </p>

            {/* Interactive Theme Preview Bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                Try Themes:
              </span>
              {PREVIEW_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setPreviewTheme(t.id)}
                  className={`pt-btn ${previewTheme === t.id ? 'pt-btn-dark' : ''}`}
                  style={{ padding: '7px 11px', fontSize: 11 }}
                >
                  <span
                    style={{
                      width: 9,
                      height: 9,
                      borderRadius: 999,
                      background: t.dot,
                      display: 'inline-block',
                    }}
                  />
                  {t.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', paddingTop: 4 }}>
              <Link href="/new" className="pt-btn pt-btn-primary" style={{ padding: '14px 22px', fontSize: 13 }}>
                <Sparkles size={16} /> Build Your Travel Kit
              </Link>
              <Link href="/t/seoul-demo" className="pt-btn" style={{ padding: '14px 20px', fontSize: 13 }}>
                Explore Sample Demo
              </Link>
            </div>

            {/* Open Existing Trip by Short Code */}
            <form
              onSubmit={handleOpenByCode}
              className="pt-card"
              style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 460 }}
            >
              <label className="pt-label" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                <KeyRound size={12} /> Already Have a Trip Short Code?
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="pt-input"
                  value={codeInput}
                  onChange={(e) => {
                    setCodeInput(e.target.value.toUpperCase());
                    if (lookupError) setLookupError('');
                  }}
                  placeholder="Enter 6-char code (e.g. SEOUL1)"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    letterSpacing: '0.14em',
                    textTransform: 'uppercase',
                    padding: '10px 12px',
                  }}
                />
                <button type="submit" disabled={lookupLoading || !codeInput.trim()} className="pt-btn pt-btn-blue">
                  {lookupLoading ? '...' : 'Open'}
                </button>
              </div>
              {lookupError && (
                <div style={{ fontSize: 12, fontWeight: 700, color: '#dc2626' }}>{lookupError}</div>
              )}
            </form>
          </div>

          {/* Live Interactive Phone Showcase Card (Anonymized Sample) */}
          <div className="pt-phone-preview" style={{ position: 'relative', top: 0 }}>
            <div
              style={{
                padding: '12px 16px',
                background: 'var(--bg-nav)',
                borderBottom: 'var(--border-width) solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div className="pt-heading" style={{ fontSize: 15 }}>Seoul City Week</div>
                <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--text-muted)' }}>SEOUL • KST 19:42</div>
              </div>
              <span className="pt-pill">Offline Ready</span>
            </div>

            <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="pt-card accent-lime" style={{ padding: 14, textAlign: 'center' }}>
                  <div style={{ fontSize: 22 }}>🚕</div>
                  <div style={{ fontSize: 10, fontWeight: 900, marginTop: 4 }}>TAXI TO STAY</div>
                  <div style={{ fontSize: 9, fontWeight: 700, opacity: 0.78 }}>익선동 한옥거리</div>
                </div>
                <div className="pt-card accent-pink" style={{ padding: 14, textAlign: 'center' }}>
                  <div style={{ fontSize: 22 }}>🦐</div>
                  <div style={{ fontSize: 10, fontWeight: 900, marginTop: 4 }}>ALLERGY CARD</div>
                  <div style={{ fontSize: 9, fontWeight: 700, opacity: 0.78 }}>갑각류 알레르기</div>
                </div>
              </div>

              <div className="pt-card" style={{ padding: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span className="pt-pill" style={{ background: 'var(--accent-lime)', color: '#111111' }}>
                    ☔ Rain Safe
                  </span>
                  <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)' }}>13:30</span>
                </div>
                <div style={{ fontSize: 14, fontWeight: 900 }}>Gwangjang Market Crawl</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>
                  Google Maps • Naver Map • 💡 Local Tips
                </div>
              </div>

              <div className="pt-card accent-yellow" style={{ padding: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: 9, fontWeight: 900, opacity: 0.7 }}>GROUP SPEND</div>
                  <div style={{ fontSize: 13, fontWeight: 900 }}>Spin &ldquo;Who Pays?&rdquo; Wheel</div>
                </div>
                <Dices size={22} strokeWidth={2.6} />
              </div>
            </div>
          </div>
        </section>

        {/* Private On-Device Recent Trips (ONLY visible on this browser) */}
        {myTrips.length > 0 && (
          <section style={{ marginTop: 40 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <h2 className="pt-section-label" style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Lock size={12} /> Your Trips (Saved Privately on This Device Only)
              </h2>
            </div>
            <div className="pt-demo-grid">
              {myTrips.map((trip) => (
                <div
                  key={trip.slug}
                  className="pt-card interactive"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}
                >
                  <Link href={`/t/${trip.slug}`} style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', gap: 6, marginBottom: 6, flexWrap: 'wrap' }}>
                      <span className="pt-pill" style={{ fontFamily: 'var(--font-mono)', background: 'var(--accent-yellow)', color: '#111111' }}>
                        {trip.shortCode}
                      </span>
                      <span className="pt-pill">{trip.city}</span>
                    </div>
                    <div className="pt-heading" style={{ fontSize: 19 }}>{trip.title}</div>
                  </Link>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Link href={`/t/${trip.slug}`} className="pt-btn pt-btn-blue" style={{ padding: '8px 12px', fontSize: 11 }}>
                      Open <ArrowRight size={13} />
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeLocalTrip(trip.slug)}
                      className="pt-btn pt-btn-icon"
                      style={{ width: 34, height: 34, color: 'var(--text-muted)' }}
                      title="Remove shortcut from this device"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Core Capabilities Grid */}
        <section className="pt-feature-grid" aria-label="Built for the street, not spreadsheets">
          {[
            {
              icon: <CreditCard size={20} strokeWidth={2.6} />,
              title: 'Show-to-Local Cards',
              body: 'Full-screen bilingual Taxi & Severe Allergy cards with region-specific hidden-ingredient warnings and instant audio playback.',
            },
            {
              icon: <Umbrella size={20} strokeWidth={2.6} />,
              title: 'AI Rough Plan + Rain Mode',
              body: 'Describe your trip style, local holidays, or road trips to auto-generate a starter plan, then flip Rain Mode when it pours.',
            },
            {
              icon: <MapPin size={20} strokeWidth={2.6} />,
              title: 'Pin Map + Local Nav Links',
              body: 'Auto-plots stays and stops on a built-in interactive map, with smart deep-links to Google, Apple, or Naver Maps by country.',
            },
            {
              icon: <Globe size={20} strokeWidth={2.6} />,
              title: 'Language & AI Guide',
              body: 'Destination survival phrasebook with tap-to-speak TTS, quick translator, currency converter, and a trip-aware AI travel agent.',
            },
            {
              icon: <Dices size={20} strokeWidth={2.6} />,
              title: 'In-App Split + Who Pays?',
              body: 'Log bills in local or home currency right from your phone, see minimum settlements, and spin the balance-weighted roulette.',
            },
            {
              icon: <WifiOff size={20} strokeWidth={2.6} />,
              title: 'Private by Default & Offline',
              body: 'Your trips are never listed publicly. Share via private link, 6-char short code, or QR code with an optional group passcode.',
            },
          ].map((feat) => (
            <div key={feat.title} className="pt-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: 'var(--bg-subtle)',
                  border: 'var(--border-width) solid var(--border-color)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {feat.icon}
              </div>
              <h2 className="pt-heading" style={{ fontSize: 17 }}>
                {feat.title}
              </h2>
              <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: 'var(--text-secondary)' }}>
                {feat.body}
              </p>
            </div>
          ))}
        </section>

        {/* Static Anonymized Example Demos Only (User trips are NEVER listed here) */}
        {showcaseTrips.length > 0 && (
          <section style={{ marginTop: 48 }}>
            <h2 className="pt-section-label">Example Demo Kits (Sample Data)</h2>
            <div className="pt-demo-grid">
              {showcaseTrips.map((trip) => (
                <Link
                  key={trip.slug}
                  href={`/t/${trip.slug}`}
                  className="pt-card interactive"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}
                >
                  <div>
                    <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
                      <span className="pt-pill">{trip.theme}</span>
                      <span className="pt-pill">{trip.destination.city}</span>
                      <span className="pt-pill" style={{ fontFamily: 'var(--font-mono)' }}>
                        {trip.shortCode}
                      </span>
                    </div>
                    <div className="pt-heading" style={{ fontSize: 20 }}>{trip.title}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 4, fontWeight: 600 }}>
                      {trip.itinerary.length} stops • {trip.infoCards.length} safety cards • {trip.travelers.length} travelers
                    </div>
                  </div>
                  <ArrowRight size={20} strokeWidth={2.8} />
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
