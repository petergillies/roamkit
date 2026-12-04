'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Compass,
  CreditCard,
  Dices,
  Globe,
  MapPin,
  Sparkles,
  Umbrella,
  WifiOff,
} from 'lucide-react';
import { PublicTrip, ThemePreset } from '@/lib/types';

interface LandingClientProps {
  showcaseTrips: PublicTrip[];
}

const PREVIEW_THEMES: { id: ThemePreset; label: string; dot: string }[] = [
  { id: 'neobrutalist', label: 'Neobrutalist', dot: '#A3E635' },
  { id: 'glass', label: 'Clean Glass', dot: '#2563EB' },
  { id: 'postcard', label: 'Postcard', dot: '#C2410C' },
  { id: 'midnight', label: 'Midnight', dot: '#FBBF24' },
];

export default function LandingClient({ showcaseTrips }: LandingClientProps) {
  const [previewTheme, setPreviewTheme] = useState<ThemePreset>('neobrutalist');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', previewTheme);
    document.documentElement.setAttribute('data-mode', previewTheme === 'midnight' ? 'dark' : 'light');
  }, [previewTheme]);

  return (
    <div className="pt-page">
      <div className="pt-container">
        {/* Top Bar */}
        <header className="pt-topbar">
          <div className="pt-brand">
            <span className="pt-brand-badge">
              <Compass size={18} strokeWidth={2.8} />
            </span>
            <span>PocketTrip</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Link href="/t/seoul-demo" className="pt-btn">
              Live Demo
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
              One bespoke pocket app for every trip you take.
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
              Punch in your destination, stay address, dietary needs, and rough ideas—no accounts, no spreadsheets. PocketTrip mints a shareable, offline-ready mobile app with your own theme, bilingual taxi &amp; allergy cards, pin map, survival phrases, and group spend wheel.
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
                <Sparkles size={16} /> Build Your Pocket App
              </Link>
              <Link href="/t/seoul-demo" className="pt-btn" style={{ padding: '14px 20px', fontSize: 13 }}>
                Explore Seoul Demo
              </Link>
            </div>
          </div>

          {/* Live Interactive Phone Showcase Card */}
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
                <div className="pt-heading" style={{ fontSize: 15 }}>Seoul 40th</div>
                <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--text-muted)' }}>SEOUL • KST 19:42</div>
              </div>
              <span className="pt-pill">Offline Ready</span>
            </div>

            <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="pt-card accent-lime" style={{ padding: 14, textAlign: 'center' }}>
                  <div style={{ fontSize: 22 }}>🚕</div>
                  <div style={{ fontSize: 10, fontWeight: 900, marginTop: 4 }}>TAXI TO STAY</div>
                  <div style={{ fontSize: 9, fontWeight: 700, opacity: 0.78 }}>익선동 한옥마을</div>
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
              title: 'Rough Plan + Rain Toggle',
              body: 'Keep dated highlights plus a Flexible Ideas bucket. When a downpour hits, flip Rain Mode to surface indoor spots immediately.',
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
              title: 'Zero Signup & Offline PWA',
              body: 'Share one link or QR code with an optional group passcode. Install to Home Screen so cards work even underground.',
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

        {/* Live Showcase Trips */}
        {showcaseTrips.length > 0 && (
          <section style={{ marginTop: 48 }}>
            <h2 className="pt-section-label">Explore Live Pocket Apps</h2>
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
