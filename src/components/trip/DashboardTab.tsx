'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cloud,
  CloudRain,
  MapPin,
  Sun,
  X,
} from 'lucide-react';
import { InfoCard, PublicTrip, WeatherDay } from '@/lib/types';
import { OTHER_CURRENCIES, POPULAR_CURRENCIES } from '@/lib/currencies';

interface DashboardTabProps {
  trip: PublicTrip;
  onOpenCard: (card: InfoCard) => void;
  onJumpToTab: (tab: 'itinerary' | 'cards' | 'map') => void;
}

export default function DashboardTab({
  trip,
  onOpenCard,
  onJumpToTab,
}: DashboardTabProps) {
  const [weather, setWeather] = useState<WeatherDay[]>([]);
  const [selectedDay, setSelectedDay] = useState<WeatherDay | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());
  const weatherStripRef = useRef<HTMLDivElement>(null);

  // Quick Currency Converter state (user can pick ANY currency; preference remembered on device)
  const localCurrency = trip.destination.localCurrency || 'USD';
  const [userCurrency, setUserCurrency] = useState<string>(() => trip.homeCurrency || 'AUD');
  const [rate, setRate] = useState<number | null>(null);
  const [amountInput, setAmountInput] = useState<string>(() =>
    ['KRW', 'JPY', 'VND', 'IDR'].includes(localCurrency) ? '10000' : '50'
  );
  const [flipped, setFlipped] = useState(false);

  // Hydrate user's saved preferred currency from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('rk_preferred_currency');
      if (saved && saved.length === 3) {
        setUserCurrency(saved);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleSelectUserCurrency = (nextCode: string) => {
    setUserCurrency(nextCode);
    try {
      localStorage.setItem('rk_preferred_currency', nextCode);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const url = `/api/weather?lat=${trip.destination.lat}&lng=${trip.destination.lng}&tz=${encodeURIComponent(trip.destination.timezone)}`;
    fetch(url)
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.days)) setWeather(d.days);
      })
      .catch(() => {});
  }, [trip.destination.lat, trip.destination.lng, trip.destination.timezone]);

  useEffect(() => {
    if (localCurrency === userCurrency) {
      setRate(1);
      return;
    }

    const cacheKey = `rk_rate_${localCurrency}_${userCurrency}`;
    const cached = typeof window !== 'undefined' ? localStorage.getItem(cacheKey) : null;
    if (cached) {
      const parsed = parseFloat(cached);
      if (!isNaN(parsed)) setRate(parsed);
    } else {
      setRate(null);
    }

    fetch(
      `/api/rates?from=${encodeURIComponent(localCurrency)}&to=${encodeURIComponent(userCurrency)}`
    )
      .then((r) => r.json())
      .then((d) => {
        if (typeof d.rate === 'number' && d.rate > 0) {
          setRate(d.rate);
          localStorage.setItem(cacheKey, String(d.rate));
        }
      })
      .catch(() => {});
  }, [localCurrency, userCurrency]);

  const tripTiming = useMemo(() => {
    const start = new Date(`${trip.startDate}T00:00:00`);
    const end = new Date(`${trip.endDate}T23:59:59`);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffDays = Math.ceil((start.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    const isActive = now >= start && now <= end;
    const isPast = now > end;
    return { diffDays: Math.max(0, diffDays), isActive, isPast };
  }, [trip.startDate, trip.endDate, now]);

  const localClock = useMemo(() => {
    try {
      return now.toLocaleTimeString('en-GB', {
        timeZone: trip.destination.timezone,
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    }
  }, [now, trip.destination.timezone]);

  const pinnedCards = useMemo(() => {
    const pinned = trip.infoCards.filter((c) => c.pinnedToHome);
    return pinned.length > 0 ? pinned : trip.infoCards.slice(0, 2);
  }, [trip.infoCards]);

  const highlights = useMemo(() => {
    const dated = trip.itinerary
      .filter((s) => s.date && s.date.trim() !== '')
      .sort((a, b) => `${a.date} ${a.time || ''}`.localeCompare(`${b.date} ${b.time || ''}`));
    return (dated.length > 0 ? dated : trip.itinerary).slice(0, 3);
  }, [trip.itinerary]);

  const renderWeatherIcon = (conditions: string, size = 16) => {
    const lower = conditions.toLowerCase();
    if (lower.includes('clear') || lower.includes('sun')) return <Sun size={size} strokeWidth={2.8} />;
    if (lower.includes('rain') || lower.includes('drizzle') || lower.includes('shower')) {
      return <CloudRain size={size} strokeWidth={2.8} />;
    }
    return <Cloud size={size} strokeWidth={2.8} />;
  };

  const convertedValue = useMemo(() => {
    const num = parseFloat(amountInput);
    if (isNaN(num) || !rate) return '—';
    const out = flipped ? num / rate : num * rate;
    return out >= 100 ? Math.round(out).toLocaleString() : out.toFixed(2);
  }, [amountInput, rate, flipped]);

  const scrollWeather = (delta: number) => {
    weatherStripRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Hero Status Card */}
      <section className="pt-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.12em', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 4 }}>
              {trip.destination.city}, {trip.destination.country} • {localClock}
            </div>
            <h2 className="pt-heading" style={{ fontSize: 24, marginBottom: 6 }}>
              {tripTiming.isActive
                ? `${trip.destination.city} is live!`
                : tripTiming.isPast
                ? `${trip.title} Memories`
                : `${trip.destination.city} Awaits`}
            </h2>
            <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>
              {trip.startDate} → {trip.endDate}
              {trip.travelers.length > 1 ? ` • ${trip.travelers.length} crew` : ''}
            </p>
          </div>

          <div
            className="pt-card accent-pink"
            style={{
              padding: '10px 14px',
              minWidth: 78,
              textAlign: 'center',
              transform: 'rotate(2deg)',
              flexShrink: 0,
            }}
          >
            <div style={{ fontSize: 28, fontWeight: 900, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
              {tripTiming.isActive ? 'NOW' : tripTiming.diffDays}
            </div>
            <div style={{ fontSize: 9, fontWeight: 900, letterSpacing: '0.12em', marginTop: 3 }}>
              {tripTiming.isActive ? 'ON TRIP' : tripTiming.isPast ? 'DONE' : 'DAYS'}
            </div>
          </div>
        </div>
      </section>

      {/* Pinned Show-to-Local Quick Cards */}
      {pinnedCards.length > 0 && (
        <section>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <h3 className="pt-section-label" style={{ margin: 0 }}>
              Quick Show-to-Local Cards
            </h3>
            <button
              type="button"
              onClick={() => onJumpToTab('cards')}
              style={{
                border: 'none',
                background: 'none',
                color: 'var(--text-secondary)',
                fontSize: 11,
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
              }}
            >
              All Cards ({trip.infoCards.length}) →
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
            {pinnedCards.slice(0, 4).map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => onOpenCard(card)}
                className={`pt-card interactive accent-${card.accent === 'red' ? 'pink' : card.accent}`}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  gap: 10,
                  padding: '18px 12px',
                }}
              >
                <div
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 999,
                    background: '#ffffff',
                    border: '2px solid #111111',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 22,
                    boxShadow: '2px 2px 0px #111111',
                  }}
                >
                  {card.icon}
                </div>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 900, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                    {card.title}
                  </div>
                  {card.subtitle && (
                    <div style={{ fontSize: 10, fontWeight: 700, opacity: 0.75, marginTop: 2 }}>
                      {card.subtitle}
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 7-Day Live Forecast (with PC scroll arrows + mouse-wheel support) */}
      {weather.length > 0 && (
        <section>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <h3 className="pt-section-label" style={{ margin: 0 }}>
              {trip.destination.city} 7-Day Forecast
            </h3>
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                type="button"
                onClick={() => scrollWeather(-180)}
                className="pt-btn pt-btn-icon"
                style={{ width: 28, height: 28 }}
                aria-label="Scroll forecast left"
              >
                <ChevronLeft size={15} strokeWidth={3} />
              </button>
              <button
                type="button"
                onClick={() => scrollWeather(180)}
                className="pt-btn pt-btn-icon"
                style={{ width: 28, height: 28 }}
                aria-label="Scroll forecast right"
              >
                <ChevronRight size={15} strokeWidth={3} />
              </button>
            </div>
          </div>
          <div
            ref={weatherStripRef}
            onWheel={(e) => {
              if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && weatherStripRef.current) {
                weatherStripRef.current.scrollLeft += e.deltaY;
              }
            }}
            className="no-scrollbar"
            style={{ display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 6, paddingTop: 2 }}
          >
            {weather.map((day) => (
              <button
                key={day.isoDate}
                type="button"
                onClick={() => setSelectedDay(day)}
                className="pt-card interactive accent-blue"
                style={{
                  flexShrink: 0,
                  minWidth: 92,
                  padding: '12px 10px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 7,
                }}
              >
                <span style={{ fontSize: 10, fontWeight: 900, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                  {day.dayLabel}
                </span>
                <div
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 999,
                    background: '#ffffff',
                    color: '#111111',
                    border: '2px solid #111111',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {renderWeatherIcon(day.conditions, 15)}
                </div>
                <span style={{ fontSize: 12, fontWeight: 900, fontVariantNumeric: 'tabular-nums' }}>
                  {day.high}° / {day.low}°
                </span>
                <span style={{ fontSize: 9, fontWeight: 800, opacity: 0.78 }}>
                  💧 {day.rainProb}%
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Pocket Currency Converter with full Home Currency Dropdown */}
      <section>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, gap: 8 }}>
          <h3 className="pt-section-label" style={{ margin: 0 }}>
            Pocket Currency Converter
          </h3>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 10, fontWeight: 800, color: 'var(--text-muted)' }}>
            <span>YOUR CURRENCY:</span>
            <select
              value={userCurrency}
              onChange={(e) => handleSelectUserCurrency(e.target.value)}
              className="pt-select"
              aria-label="Select your home currency"
              style={{
                width: 'auto',
                padding: '4px 8px',
                fontSize: 11,
                fontWeight: 800,
                borderRadius: 8,
              }}
            >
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
          </label>
        </div>

        <div className="pt-card" style={{ padding: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 4 }}>
                {flipped ? userCurrency : localCurrency}
              </div>
              <input
                type="number"
                inputMode="decimal"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="pt-input"
                style={{ padding: '10px 12px', fontSize: 16, fontWeight: 800 }}
                aria-label="Amount to convert"
              />
            </div>

            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              className="pt-btn pt-btn-yellow pt-btn-icon"
              style={{ marginTop: 16 }}
              title="Swap currencies"
              aria-label="Swap conversion direction"
            >
              <ArrowLeftRight size={16} strokeWidth={2.8} />
            </button>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 4 }}>
                {flipped ? localCurrency : userCurrency}
              </div>
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--radius-btn)',
                  background: 'var(--bg-subtle)',
                  border: 'var(--border-width) solid var(--border-subtle)',
                  fontSize: 16,
                  fontWeight: 900,
                  fontVariantNumeric: 'tabular-nums',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {convertedValue}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Upcoming Itinerary Highlights (or quick Build Plan CTA) */}
      <section>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <h3 className="pt-section-label" style={{ margin: 0 }}>
            Itinerary Highlights ({trip.itinerary.length})
          </h3>
          <button
            type="button"
            onClick={() => onJumpToTab('itinerary')}
            style={{
              border: 'none',
              background: 'none',
              color: 'var(--text-secondary)',
              fontSize: 11,
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
            }}
          >
            {trip.itinerary.length <= 1 ? 'Build Plan →' : 'Full Plan →'}
          </button>
        </div>

        {highlights.length > 0 ? (
          <div className="pt-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {highlights.map((item, idx) => (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 12,
                  paddingBottom: idx < highlights.length - 1 ? 14 : 0,
                  borderBottom: idx < highlights.length - 1 ? '1.5px solid var(--border-subtle)' : 'none',
                }}
              >
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    background: 'var(--accent-yellow)',
                    color: '#111111',
                    border: '2px solid #111111',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Clock size={17} strokeWidth={2.8} />
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 4 }}>{item.title}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span className="pt-pill">{item.time || item.date || 'Flexible'}</span>
                    {item.area && (
                      <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        <MapPin size={11} /> {item.area}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onJumpToTab('itinerary')}
            className="pt-card interactive"
            style={{ width: '100%', textAlign: 'left', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}
          >
            <div>
              <div style={{ fontSize: 15, fontWeight: 900 }}>Start Building Your Rough Plan</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                Add stops manually, paste rough notes, or auto-generate a starter plan with AI.
              </div>
            </div>
            <span className="pt-btn pt-btn-lime" style={{ fontSize: 11, flexShrink: 0 }}>
              Open Plan →
            </span>
          </button>
        )}
      </section>

      {/* Weather Detail Modal */}
      {selectedDay && (
        <div className="pt-modal-backdrop" onClick={() => setSelectedDay(null)} role="dialog" aria-modal="true">
          <div className="pt-modal" onClick={(e) => e.stopPropagation()}>
            <div className="pt-modal-header" style={{ background: 'var(--accent-blue)', color: 'var(--text-on-accent)' }}>
              <div>
                <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.1em', opacity: 0.78 }}>
                  WEATHER DETAIL • {selectedDay.date}
                </div>
                <h3 className="pt-heading" style={{ fontSize: 22, color: 'inherit', marginTop: 2 }}>
                  {selectedDay.conditions} ({selectedDay.high}° / {selectedDay.low}°)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDay(null)}
                className="pt-btn pt-btn-icon"
                style={{ background: '#ffffff', color: '#111111' }}
              >
                <X size={18} strokeWidth={3} />
              </button>
            </div>
            <div className="pt-modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
                {[
                  { label: 'Rain Chance', value: `${selectedDay.rainProb}%`, cls: 'accent-blue' },
                  { label: 'Rainfall', value: `${selectedDay.precipMm} mm`, cls: 'accent-blue' },
                  { label: 'Max Wind', value: `${selectedDay.windKmh} km/h`, cls: 'accent-lime' },
                  { label: 'Sunrise', value: selectedDay.sunrise, cls: 'accent-yellow' },
                  { label: 'Sunset', value: selectedDay.sunset, cls: 'accent-pink' },
                ].map((stat) => (
                  <div key={stat.label} className={`pt-card ${stat.cls}`} style={{ padding: 12 }}>
                    <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: '0.1em', opacity: 0.72, textTransform: 'uppercase' }}>
                      {stat.label}
                    </div>
                    <div style={{ fontSize: 16, fontWeight: 900, marginTop: 3 }}>{stat.value}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
