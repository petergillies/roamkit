'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Calendar,
  CheckCircle2,
  CreditCard,
  Home,
  Info,
  Lock,
  Map as MapIcon,
  Moon,
  Settings,
  Share2,
  Sparkles,
  Sun,
  Wallet,
} from 'lucide-react';
import { ChatMessage, ColorMode, InfoCard, PublicTrip, TabKey, ThemePreset } from '@/lib/types';
import DashboardTab from './DashboardTab';
import ItineraryTab from './ItineraryTab';
import MapTab from './MapTab';
import CardsTab from './CardsTab';
import LanguageTab from './LanguageTab';
import LogisticsTab from './LogisticsTab';
import BudgetTab from './BudgetTab';
import SafetyCardModal from './SafetyCardModal';
import TripSettingsModal from './TripSettingsModal';
import ShareTripModal from './ShareTripModal';

interface LockedPreview {
  slug: string;
  title: string;
  subtitle?: string;
  theme: ThemePreset;
  defaultMode: ColorMode;
  city: string;
  country: string;
}

interface TripAppShellProps {
  slug: string;
  initialTrip: PublicTrip | null;
  initialLocked: boolean;
  lockedPreview?: LockedPreview;
}

export default function TripAppShell({
  slug,
  initialTrip,
  initialLocked,
  lockedPreview,
}: TripAppShellProps) {
  const [trip, setTrip] = useState<PublicTrip | null>(initialTrip);
  const [locked, setLocked] = useState(initialLocked);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [unlockError, setUnlockError] = useState('');
  const [unlocking, setUnlocking] = useState(false);

  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [activeCard, setActiveCard] = useState<InfoCard | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [justCreated, setJustCreated] = useState(false);
  const [toast, setToast] = useState<string>('');

  const [colorMode, setColorMode] = useState<ColorMode>(
    initialTrip?.defaultMode || lockedPreview?.defaultMode || 'light'
  );

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => [
    {
      role: 'assistant',
      text: initialTrip
        ? `Hey! I'm your ${initialTrip.destination.city} pocket guide. I know your rough plan, stay address, and dietary cards—ask me anything!`
        : "Hey! I'm your local travel companion. Ask me anything!",
    },
  ]);

  const longPressRef = useRef<number | null>(null);

  const activeTheme: ThemePreset = trip?.theme || lockedPreview?.theme || 'neobrutalist';

  // Apply theme & mode to documentElement + offline localStorage backup
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', activeTheme);
    document.documentElement.setAttribute('data-mode', colorMode);
  }, [activeTheme, colorMode]);

  // Auto-open Share & Short Code modal right after minting a new trip
  useEffect(() => {
    if (typeof window === 'undefined' || !trip) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('created') === '1') {
      setJustCreated(true);
      setShowShare(true);
      params.delete('created');
      const nextUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}`;
      window.history.replaceState({}, '', nextUrl);
    }
  }, [trip]);

  useEffect(() => {
    if (trip) {
      try {
        localStorage.setItem(`rk_offline_${slug}`, JSON.stringify(trip));
        // Save privately on THIS device only (never publicly listed) so user can reopen from Home
        if (!['seoul-demo', 'kyoto-autumn'].includes(trip.slug)) {
          const raw = localStorage.getItem('rk_recent_trips');
          const prev = raw ? (JSON.parse(raw) as Array<{ slug: string; shortCode: string; title: string; city: string; theme: ThemePreset }>) : [];
          const next = [
            {
              slug: trip.slug,
              shortCode: trip.shortCode,
              title: trip.title,
              city: trip.destination.city,
              theme: trip.theme,
            },
            ...prev.filter((item) => item.slug !== trip.slug),
          ].slice(0, 8);
          localStorage.setItem('rk_recent_trips', JSON.stringify(next));
        }
      } catch {
        // ignore quota errors
      }
    } else if (!locked) {
      // Try offline cache if server couldn't reach
      try {
        const cached = localStorage.getItem(`rk_offline_${slug}`);
        if (cached) setTrip(JSON.parse(cached));
      } catch {
        // ignore
      }
    }
  }, [trip, slug, locked]);

  const flashToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2200);
  }, []);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcodeInput.trim() || unlocking) return;
    setUnlocking(true);
    setUnlockError('');
    try {
      const res = await fetch(`/api/trips/${encodeURIComponent(slug)}/unlock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setUnlockError(data.error || 'Incorrect passcode');
        return;
      }
      setTrip(data.trip);
      setLocked(false);
      setChatMessages([
        {
          role: 'assistant',
          text: `Hey! I'm your ${data.trip.destination.city} pocket guide. Ask me anything about your plan!`,
        },
      ]);
    } catch {
      setUnlockError('Could not verify passcode. Check connection.');
    } finally {
      setUnlocking(false);
    }
  };

  const handleUpdateTrip = useCallback(
    async (patch: Partial<PublicTrip> & { newPasscode?: string }) => {
      if (!trip) return;

      // Optimistic local state update
      const optimistic: PublicTrip = {
        ...trip,
        ...patch,
        enabledModules: patch.enabledModules
          ? { ...trip.enabledModules, ...patch.enabledModules }
          : trip.enabledModules,
      };
      setTrip(optimistic);
      if (patch.defaultMode) setColorMode(patch.defaultMode);

      try {
        const res = await fetch(`/api/trips/${encodeURIComponent(slug)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.trip) setTrip(data.trip);
          flashToast('Saved');
        }
      } catch {
        flashToast('Saved offline');
      }
    },
    [trip, slug, flashToast]
  );

  // Build bottom nav dynamically from enabled modules
  const navItems = useMemo(() => {
    if (!trip) return [];
    const items: { id: TabKey; label: string; icon: React.ReactNode; accent: string }[] = [
      { id: 'home', label: 'Home', icon: <Home size={18} strokeWidth={2.8} />, accent: 'var(--accent-lime)' },
    ];
    if (trip.enabledModules.itinerary || trip.itinerary.length > 0) {
      items.push({ id: 'itinerary', label: 'Plan', icon: <Calendar size={18} strokeWidth={2.8} />, accent: 'var(--accent-blue)' });
    }
    if (trip.enabledModules.map) {
      items.push({ id: 'map', label: 'Map', icon: <MapIcon size={18} strokeWidth={2.8} />, accent: 'var(--accent-yellow)' });
    }
    if (trip.enabledModules.cards) {
      items.push({ id: 'cards', label: 'Cards', icon: <CreditCard size={18} strokeWidth={2.8} />, accent: 'var(--accent-pink)' });
    }
    if (trip.enabledModules.budget) {
      items.push({ id: 'budget', label: 'Spend', icon: <Wallet size={18} strokeWidth={2.8} />, accent: 'var(--accent-pink)' });
    }
    if (trip.enabledModules.logistics) {
      items.push({ id: 'logistics', label: 'Info', icon: <Info size={18} strokeWidth={2.8} />, accent: 'var(--accent-blue)' });
    }
    if (trip.enabledModules.language || trip.enabledModules.aiGuide) {
      items.push({ id: 'language', label: 'Guide', icon: <Sparkles size={18} strokeWidth={2.8} />, accent: 'var(--accent-lime)' });
    }
    return items;
  }, [trip]);

  const openQuickTaxiCard = () => {
    if (!trip) return;
    const taxi = trip.infoCards.find((c) => c.type === 'taxi') || trip.infoCards[0];
    if (taxi) setActiveCard(taxi);
  };

  /* ---------------- Passcode Gate View ---------------- */
  if (locked) {
    return (
      <div
        className="pt-page"
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}
      >
        <form
          onSubmit={handleUnlock}
          className="pt-card"
          style={{ width: '100%', maxWidth: 360, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 18, padding: 28 }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
            <div className="pt-brand-badge" style={{ width: 48, height: 48, borderRadius: 14 }}>
              <Lock size={22} strokeWidth={2.8} />
            </div>
            <h1 className="pt-heading" style={{ fontSize: 30, marginTop: 6 }}>
              {lockedPreview?.title || 'Private Trip'}
            </h1>
            <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              {lockedPreview ? `${lockedPreview.city}, ${lockedPreview.country}` : 'Enter Group Passcode'}
            </p>
          </div>

          <input
            type="password"
            autoFocus
            value={passcodeInput}
            onChange={(e) => setPasscodeInput(e.target.value)}
            placeholder="••••••"
            className="pt-input"
            style={{ textAlign: 'center', fontSize: 20, letterSpacing: '0.35em', fontWeight: 900 }}
          />

          {unlockError && (
            <div style={{ fontSize: 12, fontWeight: 800, color: '#dc2626' }}>{unlockError}</div>
          )}

          <button type="submit" disabled={unlocking} className="pt-btn pt-btn-primary" style={{ width: '100%', padding: '14px 16px' }}>
            {unlocking ? 'Checking...' : 'Unlock Pocket App'}
          </button>

          <Link href="/" style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>
            ← Back to RoamKit
          </Link>
        </form>
      </div>
    );
  }

  /* ---------------- Not Found View ---------------- */
  if (!trip) {
    return (
      <div className="pt-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: 24 }}>
        <div className="pt-card" style={{ maxWidth: 380, textAlign: 'center', padding: 28 }}>
          <h1 className="pt-heading" style={{ fontSize: 26, marginBottom: 10 }}>
            Trip Not Found
          </h1>
          <p style={{ margin: '0 0 18px', fontSize: 13.5, color: 'var(--text-secondary)' }}>
            We couldn&apos;t find a pocket app at <code>/t/{slug}</code>.
          </p>
          <Link href="/new" className="pt-btn pt-btn-primary">
            Create Your Own Pocket App
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-app-backdrop">
      <div className="pt-app-shell">
        {toast && (
          <div className="pt-toast">
            <CheckCircle2 size={15} color="var(--accent-lime)" strokeWidth={3} />
            {toast}
          </div>
        )}

        {/* Sticky App Header */}
        <header className="pt-app-header">
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <h1
                className="pt-heading"
                style={{
                  fontSize: 19,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {trip.title}
              </h1>
            </div>
            <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase', marginTop: 2 }}>
              {trip.destination.city} • CODE: <span style={{ fontFamily: 'var(--font-mono)' }}>{trip.shortCode}</span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              onClick={() => {
                setJustCreated(false);
                setShowShare(true);
              }}
              className="pt-btn pt-btn-icon pt-btn-pink"
              title="Share Link, Short Code & QR"
              aria-label="Share Trip"
            >
              <Share2 size={16} strokeWidth={2.8} />
            </button>
            <button
              type="button"
              onClick={() => setColorMode((m) => (m === 'light' ? 'dark' : 'light'))}
              className={`pt-btn pt-btn-icon ${colorMode === 'light' ? 'pt-btn-blue' : 'pt-btn-yellow'}`}
              title="Toggle Light/Dark mode"
              aria-label="Toggle Light or Dark mode"
            >
              {colorMode === 'light' ? <Moon size={16} strokeWidth={2.8} /> : <Sun size={16} strokeWidth={2.8} />}
            </button>
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="pt-btn pt-btn-icon pt-btn-lime"
              title="Theme & Settings"
              aria-label="Customize Trip"
            >
              <Settings size={16} strokeWidth={2.8} />
            </button>
          </div>
        </header>

        {/* Active Tab Content */}
        <main className="pt-app-main">
          {activeTab === 'home' && (
            <DashboardTab
              trip={trip}
              onOpenCard={setActiveCard}
              onJumpToTab={(t) => setActiveTab(t)}
            />
          )}

          {activeTab === 'itinerary' && (
            <ItineraryTab
              trip={trip}
              onSaveItinerary={(itinerary) => handleUpdateTrip({ itinerary })}
              onTripUpdated={(nextTrip) => {
                setTrip(nextTrip);
                flashToast('Plan Updated');
              }}
            />
          )}

          {activeTab === 'map' && (
            <MapTab trip={trip} isDark={colorMode === 'dark'} />
          )}

          {activeTab === 'cards' && (
            <CardsTab
              trip={trip}
              onOpenCard={setActiveCard}
              onSaveCards={(infoCards) => handleUpdateTrip({ infoCards })}
            />
          )}

          {activeTab === 'logistics' && (
            <LogisticsTab
              trip={trip}
              onOpenCard={setActiveCard}
              onUpdateTrip={handleUpdateTrip}
            />
          )}

          {activeTab === 'budget' && (
            <BudgetTab
              trip={trip}
              onSaveExpenses={(expenses) => handleUpdateTrip({ expenses })}
            />
          )}

          {activeTab === 'language' && (
            <LanguageTab
              trip={trip}
              messages={chatMessages}
              setMessages={setChatMessages}
              onSavePhrases={(phrases) => handleUpdateTrip({ phrases })}
            />
          )}
        </main>

        {/* Bottom Navigation (Long-press Home for instant Taxi Card) */}
        <nav className="pt-bottom-nav" aria-label="Trip navigation">
          {navItems.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                onTouchStart={() => {
                  if (tab.id === 'home') {
                    longPressRef.current = window.setTimeout(openQuickTaxiCard, 850);
                  }
                }}
                onTouchEnd={() => {
                  if (longPressRef.current) {
                    clearTimeout(longPressRef.current);
                    longPressRef.current = null;
                  }
                }}
                className={`pt-nav-item ${active ? 'active' : ''}`}
                style={{ '--nav-accent': tab.accent } as React.CSSProperties}
              >
                <span className="pt-nav-item-icon">{tab.icon}</span>
                <span className="pt-nav-label">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Full-screen Bilingual Safety Card Modal */}
        {activeCard && (
          <SafetyCardModal
            card={activeCard}
            localLanguageCode={trip.destination.localLanguageCode}
            onClose={() => setActiveCard(null)}
          />
        )}

        {/* Dedicated Share, Short Code & QR Modal */}
        {showShare && (
          <ShareTripModal
            trip={trip}
            justCreated={justCreated}
            onUpdatePasscode={(newPasscode) => handleUpdateTrip({ newPasscode })}
            onClose={() => {
              setShowShare(false);
              setJustCreated(false);
            }}
          />
        )}

        {/* Share, QR & Live Theme Switcher Modal */}
        {showSettings && (
          <TripSettingsModal
            trip={trip}
            onUpdateTrip={handleUpdateTrip}
            onClose={() => setShowSettings(false)}
          />
        )}
      </div>
    </div>
  );
}
