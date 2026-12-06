'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Calendar,
  Check,
  Compass,
  CreditCard,
  Lock,
  MapPin,
  Plane,
  Sparkles,
  Trash2,
  Wallet,
  WifiOff,
} from 'lucide-react';
import { PublicTrip, ThemePreset } from '@/lib/types';
import AnimatedPhoneBrowser, { BrowserScreenId } from './landing/AnimatedPhoneBrowser';
import AmbientBrowserBackdrop from './landing/AmbientBrowserBackdrop';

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

const HERO_SCREENS: BrowserScreenId[] = ['plan', 'map', 'logistics', 'spend'];

const STORY_CHAPTERS: {
  id: BrowserScreenId;
  num: string;
  eyebrow: string;
  title: string;
  body: string;
  points: string[];
  url: string;
  city: string;
  dates: string;
  temp: string;
}[] = [
  {
    id: 'plan',
    num: '01',
    eyebrow: 'Itineraries',
    title: 'A realistic day-by-day plan in minutes.',
    body: 'Start from your own rough notes or let RoamKit draft a tailored starter itinerary around your dates, pace, and interests—then adjust stops anytime on the road.',
    points: [
      'Organize stops by day plus a flexible Ideas shelf',
      'Tag indoor stops and filter for rainy-day backups',
      'Add places in seconds with automatic map coordinates',
    ],
    url: 'roamkit.app/t/lisbon',
    city: 'Lisbon Getaway',
    dates: 'Oct 14 – 18 · Offline Ready',
    temp: '22°C',
  },
  {
    id: 'map',
    num: '02',
    eyebrow: 'Interactive Map',
    title: 'See every stay, landmark, and spot together.',
    body: 'Every hotel, restaurant, beach, and saved stop plots automatically onto one interactive map, with one-tap navigation to your preferred maps app.',
    points: [
      'Automatic pins for stays and daily itinerary stops',
      'Filter map pins by stays, all stops, or indoor options',
      'One-tap directions in Google, Apple, or local map apps',
    ],
    url: 'roamkit.app/t/kyoto',
    city: 'Kyoto Autumn',
    dates: 'Nov 10 – 15 · Offline Ready',
    temp: '17°C',
  },
  {
    id: 'logistics',
    num: '03',
    eyebrow: 'Flights & Stays',
    title: 'Smart flight checks, verified stays, and trip essentials.',
    body: 'Look up flight schedules and live status by flight number, auto-complete verified accommodation addresses, and keep Wi-Fi, check-in details, and checklists offline.',
    points: [
      'Look up flight routes, terminals, and live status by number',
      'Smart address autocomplete pins accommodations accurately',
      'Full-screen local address and travel reference cards',
    ],
    url: 'roamkit.app/t/fiji-coast',
    city: 'Fiji Coast Week',
    dates: 'Jul 10 – 17 · Offline Ready',
    temp: '27°C',
  },
  {
    id: 'spend',
    num: '04',
    eyebrow: 'Money & Groups',
    title: 'Convert prices and split expenses effortlessly.',
    body: 'Check live exchange rates in any world currency right from your home screen, log group spending on the spot, and see the simplest way to settle up.',
    points: [
      'Live currency converter with rate source & update time',
      'Log bills in any currency with instant trip-currency totals',
      'Automatic balances and minimum-transfer settlements',
    ],
    url: 'roamkit.app/t/amalfi',
    city: 'Amalfi Road Trip',
    dates: 'Sep 4 – 11 · Offline Ready',
    temp: '25°C',
  },
];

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
    icon: <Plane size={18} strokeWidth={2.4} />,
    title: 'Smart Flights & Stays',
    body: 'Auto-fill flight schedules and live status, verify hotel addresses, and keep check-in notes handy.',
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
    icon: <WifiOff size={18} strokeWidth={2.4} />,
    title: 'Private & Offline',
    body: 'Share with a private link, code, or QR—and open your full trip even without reception.',
  },
];

const STEPS = [
  {
    num: '01',
    title: 'Pick destination & dates',
    body: 'RoamKit wires up local currency, timezone, live weather, and emergency contacts automatically.',
  },
  {
    num: '02',
    title: 'Shape your guide',
    body: 'Add your stay, flights, and preferences—or paste rough notes to draft a starter itinerary.',
  },
  {
    num: '03',
    title: 'Share & go offline',
    body: 'Send one private link, short code, or QR to travel companions and add it straight to your home screen.',
  },
];

export default function LandingClient({ showcaseTrips }: LandingClientProps) {
  const router = useRouter();
  const [previewTheme, setPreviewTheme] = useState<ThemePreset>('neobrutalist');
  const [heroScreen, setHeroScreen] = useState<BrowserScreenId>('plan');
  const [heroAutoPlay, setHeroAutoPlay] = useState(true);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [scrolled, setScrolled] = useState(false);

  const [codeInput, setCodeInput] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [myTrips, setMyTrips] = useState<LocalSavedTrip[]>([]);

  const chapterRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Apply live theme to document
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', previewTheme);
    document.documentElement.setAttribute('data-mode', previewTheme === 'midnight' ? 'dark' : 'light');
  }, [previewTheme]);

  // Sticky header elevation on scroll
  useEffect(() => {
    const onScroll = () => setScrolled((window.scrollY || 0) > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Auto-cycle hero mobile browser screens until user interacts
  useEffect(() => {
    if (!heroAutoPlay) return;
    const id = window.setInterval(() => {
      setHeroScreen((prev) => {
        const idx = HERO_SCREENS.indexOf(prev);
        return HERO_SCREENS[(idx + 1) % HERO_SCREENS.length];
      });
    }, 4800);
    return () => window.clearInterval(id);
  }, [heroAutoPlay]);

  // Modern scroll-reveal observer for smooth sliding sections
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('.pt-reveal'));
    if (els.length === 0) return;

    if (typeof IntersectionObserver === 'undefined') {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
    );

    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [myTrips.length]);

  // Sticky scrollytelling observer — syncs sticky phone browser with the chapter in view
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute('data-chapter-idx'));
            if (!isNaN(idx)) setActiveChapterIdx(idx);
          }
        }
      },
      { threshold: 0.45, rootMargin: '-18% 0px -32% 0px' }
    );

    chapterRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  // Load private on-device recent trips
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

  const activeChapter = STORY_CHAPTERS[activeChapterIdx] || STORY_CHAPTERS[0];

  return (
    <div className="pt-page pt-landing-root">
      {/* Living Animated Mobile Browser Backdrop */}
      <AmbientBrowserBackdrop />

      {/* Sticky Modern Top Bar */}
      <header className={`pt-sticky-header ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="pt-sticky-header-inner">
          <Link href="/" className="pt-brand">
            <span className="pt-brand-badge">
              <Compass size={18} strokeWidth={2.6} />
            </span>
            <span>RoamKit</span>
          </Link>

          <nav className="pt-header-links" aria-label="Page sections">
            <a href="#tour">Walkthrough</a>
            <a href="#features">Features</a>
            <a href="#how-it-works">How it works</a>
            <a href="#samples">Samples</a>
          </nav>

          <div className="pt-topbar-actions">
            <Link href="/t/seoul-demo" className="pt-btn">
              Demo
            </Link>
            <Link href="/new" className="pt-btn pt-btn-primary">
              Start a Trip <ArrowRight size={14} strokeWidth={2.6} />
            </Link>
          </div>
        </div>
      </header>

      <main className="pt-container pt-landing-foreground">
        {/* Hero Section */}
        <section className="pt-hero-grid pt-hero-kinetic">
          <div className="pt-hero-copy">
            <h1 className="pt-heading pt-hero-title">
              Plan your trip. Carry it anywhere.
            </h1>

            <p className="pt-hero-subtitle">
              Keep your itinerary, interactive maps, flights, stays, and shared expenses in one private mobile guide. Ready offline and easy to share—no account required.
            </p>

            <div className="pt-hero-actions">
              <Link href="/new" className="pt-btn pt-btn-primary" style={{ padding: '14px 24px', fontSize: 13 }}>
                Start a Trip <ArrowRight size={15} strokeWidth={2.6} />
              </Link>
              <Link href="/t/seoul-demo" className="pt-btn" style={{ padding: '14px 20px', fontSize: 13 }}>
                Explore Demo
              </Link>
            </div>

            <div className="pt-trust-row">
              <span><Check size={13} strokeWidth={3} /> No sign-up</span>
              <span><Check size={13} strokeWidth={3} /> Works offline</span>
              <span><Check size={13} strokeWidth={3} /> Private by default</span>
            </div>

            {/* Inline Code Lookup */}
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

          {/* Right: Live Auto-Cycling Phone Browser Showcase + Theme Switcher */}
          <div className="pt-phone-stage">
            <AnimatedPhoneBrowser
              screen={heroScreen}
              onSelectScreen={(next) => {
                setHeroAutoPlay(false);
                setHeroScreen(next);
              }}
              interactive
            />

            {/* Segmented Theme Switcher */}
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
          <section className="pt-landing-section pt-reveal" aria-label="Recent trips">
            <div className="pt-section-head">
              <h2 className="pt-heading" style={{ fontSize: 24 }}>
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

        {/* Interactive Sticky Scrollytelling Walkthrough */}
        <section id="tour" className="pt-landing-section pt-story-section" aria-label="Interactive product walkthrough">
          <div className="pt-section-head pt-reveal">
            <div>
              <div className="pt-section-label">Interactive Walkthrough</div>
              <h2 className="pt-heading" style={{ fontSize: 'clamp(24px, 3vw, 34px)' }}>
                Built for every moment of the trip
              </h2>
            </div>
            <span style={{ fontSize: 13.5, color: 'var(--text-secondary)', maxWidth: 360 }}>
              Scroll through each section—or tap a chapter—to see how RoamKit works on your phone.
            </span>
          </div>

          {/* Mobile Quick Chapter Tabs */}
          <div className="pt-story-mobile-tabs" role="tablist" aria-label="Walkthrough chapters">
            {STORY_CHAPTERS.map((ch, idx) => (
              <button
                key={ch.id}
                type="button"
                role="tab"
                aria-selected={activeChapterIdx === idx}
                onClick={() => setActiveChapterIdx(idx)}
                className={`pt-theme-option ${activeChapterIdx === idx ? 'active' : ''}`}
              >
                {ch.num} · {ch.eyebrow}
              </button>
            ))}
          </div>

          <div className="pt-story-layout">
            {/* Scrolling Chapters Column */}
            <div className="pt-story-chapters">
              {STORY_CHAPTERS.map((ch, idx) => {
                const isActive = activeChapterIdx === idx;
                return (
                  <div
                    key={ch.id}
                    ref={(el) => {
                      chapterRefs.current[idx] = el;
                    }}
                    data-chapter-idx={idx}
                    onClick={() => setActiveChapterIdx(idx)}
                    className={`pt-card pt-story-card pt-reveal ${isActive ? 'is-active' : ''}`}
                    style={{ transitionDelay: `${idx * 40}ms` }}
                  >
                    <div className="pt-story-meta">
                      <span className="pt-story-num">{ch.num}</span>
                      <span className="pt-pill">{ch.eyebrow}</span>
                    </div>
                    <h3 className="pt-heading" style={{ fontSize: 22 }}>
                      {ch.title}
                    </h3>
                    <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.6, color: 'var(--text-secondary)' }}>
                      {ch.body}
                    </p>
                    <ul className="pt-story-points">
                      {ch.points.map((pt) => (
                        <li key={pt}>
                          <Check size={14} strokeWidth={2.8} className="pt-story-check" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>

            {/* Sticky Phone Browser Stage */}
            <div className="pt-story-stage">
              <div className="pt-story-sticky">
                <AnimatedPhoneBrowser
                  screen={activeChapter.id}
                  onSelectScreen={(s) => {
                    const idx = STORY_CHAPTERS.findIndex((c) => c.id === s);
                    if (idx >= 0) setActiveChapterIdx(idx);
                  }}
                  url={activeChapter.url}
                  city={activeChapter.city}
                  dates={activeChapter.dates}
                  temp={activeChapter.temp}
                  interactive
                />
                <div className="pt-story-dots" aria-hidden="true">
                  {STORY_CHAPTERS.map((ch, idx) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setActiveChapterIdx(idx)}
                      className={`pt-story-dot ${activeChapterIdx === idx ? 'active' : ''}`}
                      tabIndex={-1}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Comprehensive Capabilities Grid */}
        <section id="features" className="pt-landing-section" aria-label="Features">
          <div className="pt-section-head pt-reveal">
            <div>
              <div className="pt-section-label">Capabilities</div>
              <h2 className="pt-heading" style={{ fontSize: 'clamp(24px, 3vw, 32px)' }}>
                Everything in one place
              </h2>
            </div>
            <span style={{ fontSize: 13.5, color: 'var(--text-muted)', fontWeight: 500 }}>
              Solo getaways, couples, road trips, and group holidays
            </span>
          </div>

          <div className="pt-feature-grid">
            {FEATURES.map((feat, idx) => (
              <div
                key={feat.title}
                className="pt-card pt-feature-card pt-reveal"
                style={{ transitionDelay: `${(idx % 3) * 70}ms` }}
              >
                <div className="pt-feature-icon">{feat.icon}</div>
                <h3 className="pt-heading" style={{ fontSize: 16, marginTop: 2 }}>
                  {feat.title}
                </h3>
                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.58, color: 'var(--text-secondary)' }}>
                  {feat.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="pt-landing-section" aria-label="How it works">
          <div className="pt-section-head pt-reveal">
            <div>
              <div className="pt-section-label">How It Works</div>
              <h2 className="pt-heading" style={{ fontSize: 'clamp(24px, 3vw, 32px)' }}>
                Ready in under two minutes
              </h2>
            </div>
            <span style={{ fontSize: 13.5, color: 'var(--text-muted)', fontWeight: 500 }}>
              No downloads, no accounts, no spreadsheets
            </span>
          </div>

          <div className="pt-steps-grid">
            {STEPS.map((step, idx) => (
              <div
                key={step.num}
                className="pt-card pt-step-card pt-reveal"
                style={{ transitionDelay: `${idx * 80}ms` }}
              >
                <div className="pt-step-num">{step.num}</div>
                <h3 className="pt-heading" style={{ fontSize: 17 }}>
                  {step.title}
                </h3>
                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.58, color: 'var(--text-secondary)' }}>
                  {step.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Sample Trips */}
        {showcaseTrips.length > 0 && (
          <section id="samples" className="pt-landing-section" aria-label="Sample trips">
            <div className="pt-section-head pt-reveal">
              <div>
                <div className="pt-section-label">Live Examples</div>
                <h2 className="pt-heading" style={{ fontSize: 'clamp(24px, 3vw, 32px)' }}>
                  Explore a sample trip
                </h2>
              </div>
              <span style={{ fontSize: 13.5, color: 'var(--text-muted)', fontWeight: 500 }}>
                Try a finished guide in your browser
              </span>
            </div>

            <div className="pt-demo-grid">
              {showcaseTrips.map((trip, idx) => (
                <Link
                  key={trip.slug}
                  href={`/t/${trip.slug}`}
                  className="pt-card interactive pt-demo-card pt-reveal"
                  style={{ transitionDelay: `${idx * 80}ms` }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', gap: 6, marginBottom: 8, flexWrap: 'wrap' }}>
                      <span className="pt-pill">{trip.destination.city}</span>
                      <span className="pt-pill">{trip.theme}</span>
                    </div>
                    <div className="pt-heading" style={{ fontSize: 20 }}>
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

        {/* Polished Closing CTA Band */}
        <section className="pt-landing-section pt-reveal" aria-label="Get started">
          <div className="pt-card pt-cta-band">
            <div style={{ maxWidth: 520, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="pt-section-label" style={{ margin: 0 }}>
                <CreditCard size={12} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                Free · Private · Offline-Ready
              </div>
              <h2 className="pt-heading" style={{ fontSize: 'clamp(24px, 3.2vw, 34px)' }}>
                Ready for your next trip?
              </h2>
              <p style={{ margin: 0, fontSize: 15, lineHeight: 1.58, color: 'var(--text-secondary)' }}>
                Create a dedicated travel guide in under two minutes and share it with everyone coming along.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', flexShrink: 0 }}>
              <Link href="/new" className="pt-btn pt-btn-primary" style={{ padding: '14px 24px', fontSize: 13 }}>
                Start a Trip <ArrowRight size={15} strokeWidth={2.6} />
              </Link>
              <Link href="/t/seoul-demo" className="pt-btn" style={{ padding: '14px 20px', fontSize: 13 }}>
                View Demo
              </Link>
            </div>
          </div>
        </section>

        {/* Minimal Footer */}
        <footer className="pt-footer">
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Compass size={15} strokeWidth={2.5} />
            <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>RoamKit</span>
            <span>· Private travel guides, no sign-up required.</span>
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 16 }}>
            <a href="#tour">Walkthrough</a>
            <a href="#features">Features</a>
            <Link href="/new" style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
              Start a Trip →
            </Link>
          </div>
        </footer>
      </main>
    </div>
  );
}
