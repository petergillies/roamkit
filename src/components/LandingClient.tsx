'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Calendar,
  Compass,
  CreditCard,
  Home,
  Lock,
  Map as MapIcon,
  MapPin,
  Sparkles,
  Sun,
  Trash2,
  Wallet,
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
  { id: 'neobrutalist', label: 'Bold', dot: '#A3E635' },
  { id: 'glass', label: 'Glass', dot: '#2563EB' },
  { id: 'postcard', label: 'Postcard', dot: '#C2410C' },
  { id: 'midnight', label: 'Midnight', dot: '#FBBF24' },
];

const PREVIEW_DAYS: Record<
  'day1' | 'day2' | 'day3',
  { label: string; stops: { time: string; title: string; meta: string }[] }
> = {
  day1: {
    label: 'Day 1',
    stops: [
      { time: '09:30', title: 'Pastéis de Belém', meta: 'Breakfast · Belém' },
      { time: '12:00', title: 'LX Factory & Waterfront', meta: 'Explore · Alcântara' },
      { time: '18:30', title: 'Miradouro da Graça', meta: 'Sunset · Alfama' },
    ],
  },
  day2: {
    label: 'Day 2',
    stops: [
      { time: '09:00', title: 'Sintra Coastal Drive', meta: 'Day Trip · Cascais' },
      { time: '13:30', title: 'Praia da Adraga', meta: 'Beach · Colares' },
      { time: '20:00', title: 'Taberna da Rua das Flores', meta: 'Dinner · Chiado' },
    ],
  },
  day3: {
    label: 'Day 3',
    stops: [
      { time: '10:00', title: 'Feira da Ladra Market', meta: 'Shopping · São Vicente' },
      { time: '14:00', title: 'Tile Museum (MNAz)', meta: 'Culture · Xabregas' },
      { time: '19:30', title: 'Bairro Alto Tapas', meta: 'Drinks · Bairro Alto' },
    ],
  },
};

const FEATURES = [
  {
    icon: <Calendar size={18} strokeWidth={2.4} />,
    title: 'Day-by-Day Plans',
    body: 'Build a flexible itinerary in minutes, organize stops by day, and update plans as you go.',
  },
  {
    icon: <MapPin size={18} strokeWidth={2.4} />,
    title: 'Interactive Map',
    body: 'See stays, restaurants, and saved spots together on one map with one-tap directions.',
  },
  {
    icon: <Sparkles size={18} strokeWidth={2.4} />,
    title: 'Local Travel Guide',
    body: 'Get nearby recommendations, useful local phrases, and instant currency conversions anytime.',
  },
  {
    icon: <Wallet size={18} strokeWidth={2.4} />,
    title: 'Shared Expenses',
    body: 'Track group spending in any currency and keep everyone’s balances settled automatically.',
  },
  {
    icon: <CreditCard size={18} strokeWidth={2.4} />,
    title: 'Quick Reference Cards',
    body: 'Keep addresses, bookings, and essential local notes ready for full-screen access.',
  },
  {
    icon: <WifiOff size={18} strokeWidth={2.4} />,
    title: 'Private & Offline',
    body: 'Share with a private link, code, or QR—and open your full trip even without reception.',
  },
];

export default function LandingClient({ showcaseTrips }: LandingClientProps) {
  const router = useRouter();
  const [previewTheme, setPreviewTheme] = useState<ThemePreset>('neobrutalist');
  const [previewDay, setPreviewDay] = useState<'day1' | 'day2' | 'day3'>('day1');
  const [codeInput, setCodeInput] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [myTrips, setMyTrips] = useState<LocalSavedTrip[]>([]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', previewTheme);
    document.documentElement.setAttribute('data-mode', previewTheme === 'midnight' ? 'dark' : 'light');
  }, [previewTheme]);

  // Load private on-device recent trips (stored only in this browser)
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

  const activeStops = PREVIEW_DAYS[previewDay].stops;

  return (
    <div className="pt-page">
      <div className="pt-container">
        {/* Top Bar */}
        <header className="pt-topbar">
          <Link href="/" className="pt-brand">
            <span className="pt-brand-badge">
              <Compass size={18} strokeWidth={2.6} />
            </span>
            <span>RoamKit</span>
          </Link>

          <nav className="pt-topbar-actions" aria-label="Primary">
            <Link href="/t/seoul-demo" className="pt-btn">
              Demo
            </Link>
            <Link href="/new" className="pt-btn pt-btn-primary">
              Start a Trip <ArrowRight size={14} strokeWidth={2.6} />
            </Link>
          </nav>
        </header>

        {/* Hero */}
        <section className="pt-hero-grid">
          <div className="pt-hero-copy">
            <h1 className="pt-heading pt-hero-title">
              Plan your trip. Carry it anywhere.
            </h1>

            <p className="pt-hero-subtitle">
              Keep your itinerary, maps, bookings, and shared expenses in one private travel guide. Ready offline and easy to share—no account required.
            </p>

            <div className="pt-hero-actions">
              <Link href="/new" className="pt-btn pt-btn-primary" style={{ padding: '13px 22px', fontSize: 13 }}>
                Start a Trip <ArrowRight size={15} strokeWidth={2.6} />
              </Link>
              <Link href="/t/seoul-demo" className="pt-btn" style={{ padding: '13px 20px', fontSize: 13 }}>
                View Demo
              </Link>
            </div>

            {/* Compact Code Lookup */}
            <form onSubmit={handleOpenByCode} className="pt-code-bar">
              <label htmlFor="trip-code-input" className="pt-label" style={{ margin: 0 }}>
                Have a trip code?
              </label>
              <div className="pt-code-bar-row">
                <input
                  id="trip-code-input"
                  className="pt-input pt-code-input"
                  value={codeInput}
                  onChange={(e) => {
                    setCodeInput(e.target.value.toUpperCase());
                    if (lookupError) setLookupError('');
                  }}
                  placeholder="ENTER CODE"
                  aria-label="Trip code"
                />
                <button type="submit" disabled={lookupLoading || !codeInput.trim()} className="pt-btn">
                  {lookupLoading ? '...' : 'Open'}
                </button>
              </div>
              {lookupError && (
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-red)' }}>{lookupError}</div>
              )}
            </form>
          </div>

          {/* Interactive Mobile App Preview + Theme Switcher */}
          <div className="pt-phone-stage">
            <div className="pt-phone-preview" aria-label="Interactive mobile trip preview">
              <div className="pt-phone-header">
                <div>
                  <div className="pt-heading" style={{ fontSize: 16 }}>Lisbon Getaway</div>
                  <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginTop: 2 }}>
                    Oct 14 – 18 · Offline Ready
                  </div>
                </div>
                <span className="pt-pill" style={{ gap: 4 }}>
                  <Sun size={11} strokeWidth={2.6} /> 22°C
                </span>
              </div>

              <div className="pt-phone-body">
                {/* Interactive Day Tabs */}
                <div className="pt-phone-tabs" role="tablist" aria-label="Sample itinerary days">
                  {(['day1', 'day2', 'day3'] as const).map((dayKey) => (
                    <button
                      key={dayKey}
                      type="button"
                      role="tab"
                      aria-selected={previewDay === dayKey}
                      onClick={() => setPreviewDay(dayKey)}
                      className={`pt-phone-tab ${previewDay === dayKey ? 'active' : ''}`}
                    >
                      {PREVIEW_DAYS[dayKey].label}
                    </button>
                  ))}
                  <span className="pt-phone-tab" style={{ opacity: 0.65, cursor: 'default' }}>
                    Ideas
                  </span>
                </div>

                {/* Clean Schedule List */}
                <div className="pt-phone-list">
                  {activeStops.map((stop) => (
                    <div key={stop.title} className="pt-phone-row">
                      <span className="pt-phone-time">{stop.time}</span>
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: 13,
                            fontWeight: 700,
                            color: 'var(--text-primary)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {stop.title}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>
                          {stop.meta}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Compact Summary Stats */}
                <div className="pt-phone-stats">
                  <div className="pt-phone-stat">
                    <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      Saved Map
                    </span>
                    <span style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-primary)' }}>
                      14 Places
                    </span>
                  </div>
                  <div className="pt-phone-stat">
                    <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      Expenses
                    </span>
                    <span style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-primary)' }}>
                      All Settled
                    </span>
                  </div>
                </div>
              </div>

              {/* Simulated Bottom Nav */}
              <div className="pt-phone-nav" aria-hidden="true">
                <div className="pt-phone-nav-item">
                  <Home size={14} strokeWidth={2.4} />
                  <span>Home</span>
                </div>
                <div className="pt-phone-nav-item active">
                  <Calendar size={14} strokeWidth={2.6} />
                  <span>Plan</span>
                </div>
                <div className="pt-phone-nav-item">
                  <MapIcon size={14} strokeWidth={2.4} />
                  <span>Map</span>
                </div>
                <div className="pt-phone-nav-item">
                  <Wallet size={14} strokeWidth={2.4} />
                  <span>Spend</span>
                </div>
                <div className="pt-phone-nav-item">
                  <Sparkles size={14} strokeWidth={2.4} />
                  <span>Guide</span>
                </div>
              </div>
            </div>

            {/* Compact Theme Switcher */}
            <div className="pt-theme-switcher" role="group" aria-label="Preview themes">
              {PREVIEW_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setPreviewTheme(t.id)}
                  className={`pt-theme-option ${previewTheme === t.id ? 'active' : ''}`}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 999,
                      background: t.dot,
                      display: 'inline-block',
                      flexShrink: 0,
                    }}
                  />
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Private On-Device Recent Trips */}
        {myTrips.length > 0 && (
          <section className="pt-landing-section" aria-label="Recent trips">
            <div className="pt-section-head">
              <h2 className="pt-heading" style={{ fontSize: 22 }}>
                Your Trips
              </h2>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: 12,
                  fontWeight: 600,
                  color: 'var(--text-muted)',
                }}
              >
                <Lock size={12} /> Saved privately in this browser
              </span>
            </div>

            <div className="pt-demo-grid">
              {myTrips.map((trip) => (
                <div key={trip.slug} className="pt-card interactive pt-demo-card">
                  <Link href={`/t/${trip.slug}`} style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', gap: 6, marginBottom: 8, flexWrap: 'wrap' }}>
                      <span className="pt-pill">{trip.city}</span>
                      <span className="pt-pill" style={{ fontFamily: 'var(--font-mono)' }}>
                        {trip.shortCode}
                      </span>
                    </div>
                    <div
                      className="pt-heading"
                      style={{
                        fontSize: 19,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {trip.title}
                    </div>
                  </Link>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                    <Link href={`/t/${trip.slug}`} className="pt-btn pt-btn-primary" style={{ padding: '9px 14px', fontSize: 11 }}>
                      Open
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeLocalTrip(trip.slug)}
                      className="pt-btn pt-btn-icon"
                      style={{ width: 36, height: 36, minHeight: 36, color: 'var(--text-muted)' }}
                      title="Remove from this device"
                      aria-label={`Remove ${trip.title} from this device`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Features Grid */}
        <section className="pt-landing-section" aria-label="Features">
          <div className="pt-section-head">
            <h2 className="pt-heading" style={{ fontSize: 24 }}>
              Everything in one place
            </h2>
            <span style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 500 }}>
              Built for solo trips, couples, and groups
            </span>
          </div>

          <div className="pt-feature-grid">
            {FEATURES.map((feat) => (
              <div key={feat.title} className="pt-card pt-feature-card">
                <div className="pt-feature-icon">{feat.icon}</div>
                <h3 className="pt-heading" style={{ fontSize: 16, marginTop: 2 }}>
                  {feat.title}
                </h3>
                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: 'var(--text-secondary)' }}>
                  {feat.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Sample Trips */}
        {showcaseTrips.length > 0 && (
          <section className="pt-landing-section" aria-label="Sample trips">
            <div className="pt-section-head">
              <h2 className="pt-heading" style={{ fontSize: 24 }}>
                Explore a sample trip
              </h2>
              <span style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 500 }}>
                See how a finished travel guide looks
              </span>
            </div>

            <div className="pt-demo-grid">
              {showcaseTrips.map((trip) => (
                <Link key={trip.slug} href={`/t/${trip.slug}`} className="pt-card interactive pt-demo-card">
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', gap: 6, marginBottom: 8, flexWrap: 'wrap' }}>
                      <span className="pt-pill">{trip.destination.city}</span>
                      <span className="pt-pill">{trip.theme}</span>
                    </div>
                    <div className="pt-heading" style={{ fontSize: 19 }}>
                      {trip.title}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 5, fontWeight: 500 }}>
                      {trip.itinerary.length} stops · {trip.travelers.length} travelers
                    </div>
                  </div>
                  <span className="pt-arrow-chip" aria-hidden="true">
                    <ArrowRight size={16} strokeWidth={2.6} />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Footer */}
        <footer className="pt-footer">
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Compass size={15} strokeWidth={2.5} />
            <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>RoamKit</span>
            <span>· Private travel guides, no sign-up required.</span>
          </div>
          <Link href="/new" style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
            Start a Trip →
          </Link>
        </footer>
      </div>
    </div>
  );
}
