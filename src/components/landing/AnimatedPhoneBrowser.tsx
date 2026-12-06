'use client';

import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Calendar,
  CheckCircle2,
  Home,
  Lock,
  Map as MapIcon,
  MapPin,
  Plane,
  Sun,
  Wallet,
} from 'lucide-react';

export type BrowserScreenId = 'plan' | 'map' | 'logistics' | 'spend';

interface AnimatedPhoneBrowserProps {
  screen: BrowserScreenId;
  onSelectScreen?: (screen: BrowserScreenId) => void;
  url?: string;
  city?: string;
  dates?: string;
  temp?: string;
  interactive?: boolean;
  compact?: boolean;
}

const PLAN_DAYS: {
  label: string;
  stops: { time: string; title: string; meta: string; tag: string }[];
}[] = [
  {
    label: 'Day 1',
    stops: [
      { time: '09:30', title: 'Pastéis de Belém', meta: 'Food & Drink · Belém', tag: 'Indoor' },
      { time: '12:00', title: 'LX Factory & Waterfront', meta: 'Explore · Alcântara', tag: 'Saved' },
      { time: '18:30', title: 'Miradouro da Graça', meta: 'Sunset · Alfama', tag: 'Outdoor' },
    ],
  },
  {
    label: 'Day 2',
    stops: [
      { time: '09:00', title: 'Sintra Coastal Drive', meta: 'Road Trip · Cascais', tag: 'Outdoor' },
      { time: '13:30', title: 'Praia da Adraga', meta: 'Beach & Outdoors', tag: 'Coastal' },
      { time: '20:00', title: 'Taberna da Rua das Flores', meta: 'Food & Drink · Chiado', tag: 'Booked' },
    ],
  },
];

const CURRENCY_SAMPLES = [
  { local: '45', home: '75.15', unit: '1 EUR = 1.67 AUD' },
  { local: '120', home: '200.40', unit: '1 EUR = 1.67 AUD' },
  { local: '85', home: '141.95', unit: '1 EUR = 1.67 AUD' },
];

export default function AnimatedPhoneBrowser({
  screen,
  onSelectScreen,
  url = 'roamkit.app/t/lisbon',
  city = 'Lisbon Getaway',
  dates = 'Oct 14 – 18 · Offline Ready',
  temp = '22°C',
  interactive = false,
  compact = false,
}: AnimatedPhoneBrowserProps) {
  const [tick, setTick] = useState(0);
  const [manualDay, setManualDay] = useState<number | null>(null);

  // Subtle internal simulation loop (switches highlighted row / currency sample / map pin)
  useEffect(() => {
    const id = window.setInterval(() => {
      setTick((t) => (t + 1) % 12);
    }, 2200);
    return () => window.clearInterval(id);
  }, []);

  const activeDayIdx = manualDay !== null ? manualDay : Math.floor(tick / 3) % PLAN_DAYS.length;
  const activeStopIdx = tick % 3;
  const activeCurrency = CURRENCY_SAMPLES[tick % CURRENCY_SAMPLES.length];
  const activePinIdx = tick % 3;

  const navItems: { id: BrowserScreenId; label: string; icon: React.ReactNode }[] = [
    { id: 'plan', label: 'Plan', icon: <Calendar size={13} strokeWidth={2.5} /> },
    { id: 'map', label: 'Map', icon: <MapIcon size={13} strokeWidth={2.5} /> },
    { id: 'logistics', label: 'Trips', icon: <Plane size={13} strokeWidth={2.5} /> },
    { id: 'spend', label: 'Spend', icon: <Wallet size={13} strokeWidth={2.5} /> },
  ];

  const pinDetails = [
    { name: 'AlmaLusa Baixa Hotel', sub: 'Base Stay · Verified Pin', tag: 'Stay' },
    { name: 'LX Factory Market', sub: '12 min by tram · Rain Safe', tag: 'Explore' },
    { name: 'Miradouro da Graça', sub: 'Golden hour viewpoint', tag: 'Sunset' },
  ];

  return (
    <div
      className={`pt-browser-phone ${compact ? 'is-compact' : ''}`}
      aria-label={interactive ? 'Interactive mobile browser preview' : undefined}
    >
      {/* Mobile Browser Chrome (Status Bar + Address Pill) */}
      <div className="pt-browser-chrome">
        <div className="pt-browser-status">
          <span style={{ fontVariantNumeric: 'tabular-nums' }}>9:41</span>
          <div className="pt-browser-notch" aria-hidden="true" />
          <div className="pt-browser-signal" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </div>
        <div className="pt-browser-urlbar">
          <Lock size={10} strokeWidth={2.6} style={{ opacity: 0.7, flexShrink: 0 }} />
          <span>{url}</span>
        </div>
      </div>

      {/* App Header Inside Browser */}
      <div className="pt-phone-header">
        <div style={{ minWidth: 0 }}>
          <div
            className="pt-heading"
            style={{
              fontSize: compact ? 13 : 15,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {city}
          </div>
          <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', marginTop: 2 }}>
            {dates}
          </div>
        </div>
        <span className="pt-pill" style={{ gap: 4, flexShrink: 0 }}>
          <Sun size={10} strokeWidth={2.6} /> {temp}
        </span>
      </div>

      {/* Dynamic Animated Screen Content */}
      <div className="pt-phone-body pt-screen-stage" key={screen}>
        {screen === 'plan' && (
          <>
            <div className="pt-phone-tabs" role="tablist" aria-label="Sample days">
              {PLAN_DAYS.map((day, idx) => (
                <button
                  key={day.label}
                  type="button"
                  disabled={!interactive}
                  onClick={() => setManualDay(idx)}
                  className={`pt-phone-tab ${activeDayIdx === idx ? 'active' : ''}`}
                >
                  {day.label}
                </button>
              ))}
              <span className="pt-phone-tab" style={{ opacity: 0.6, cursor: 'default' }}>
                Day 3
              </span>
              <span className="pt-phone-tab" style={{ opacity: 0.6, cursor: 'default' }}>
                Ideas
              </span>
            </div>

            <div className="pt-phone-list">
              {PLAN_DAYS[activeDayIdx].stops.map((stop, idx) => {
                const highlighted = idx === activeStopIdx;
                return (
                  <div
                    key={stop.title}
                    className={`pt-phone-row ${highlighted ? 'is-highlighted' : ''}`}
                  >
                    <span className="pt-phone-time">{stop.time}</span>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          fontSize: 12.5,
                          fontWeight: 800,
                          color: 'var(--text-primary)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {stop.title}
                      </div>
                      <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 1 }}>
                        {stop.meta}
                      </div>
                    </div>
                    <span className="pt-phone-mini-tag">{stop.tag}</span>
                  </div>
                );
              })}
            </div>

            <div className="pt-phone-stats">
              <div className="pt-phone-stat">
                <span className="pt-phone-stat-label">Saved Places</span>
                <span className="pt-phone-stat-val">14 Pins</span>
              </div>
              <div className="pt-phone-stat">
                <span className="pt-phone-stat-label">Rain Backup</span>
                <span className="pt-phone-stat-val">Ready</span>
              </div>
            </div>
          </>
        )}

        {screen === 'map' && (
          <>
            <div className="pt-sim-map" aria-hidden="true">
              <svg viewBox="0 0 280 156" className="pt-sim-map-svg">
                {/* Subtle coastline & streets */}
                <path
                  d="M0 118 Q 70 105, 138 122 T 280 112 L 280 156 L 0 156 Z"
                  fill="var(--accent-blue)"
                  opacity="0.16"
                />
                <path d="M18 28 L 265 44" stroke="var(--border-subtle)" strokeWidth="2" />
                <path d="M52 8 L 88 124" stroke="var(--border-subtle)" strokeWidth="2" />
                <path d="M158 10 L 136 126" stroke="var(--border-subtle)" strokeWidth="2" />
                <path d="M220 14 L 240 118" stroke="var(--border-subtle)" strokeWidth="1.5" />
                <path d="M10 74 Q 140 60 272 82" stroke="var(--border-subtle)" strokeWidth="2.5" fill="none" />

                {/* Animated itinerary route path */}
                <path
                  d="M 62 84 Q 112 42, 152 68 T 226 48"
                  fill="none"
                  stroke="var(--accent-primary)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray="6 6"
                  className="pt-sim-route"
                />

                {/* Animated Pins */}
                {[
                  { cx: 62, cy: 84, color: 'var(--accent-pink)' },
                  { cx: 152, cy: 68, color: 'var(--accent-yellow)' },
                  { cx: 226, cy: 48, color: 'var(--accent-lime)' },
                ].map((pt, idx) => (
                  <g key={idx}>
                    {activePinIdx === idx && (
                      <circle
                        cx={pt.cx}
                        cy={pt.cy}
                        r="14"
                        fill={pt.color}
                        opacity="0.28"
                        className="pt-sim-pulse"
                      />
                    )}
                    <circle
                      cx={pt.cx}
                      cy={pt.cy}
                      r={activePinIdx === idx ? 7 : 5.5}
                      fill={pt.color}
                      stroke="var(--border-color)"
                      strokeWidth="2"
                    />
                  </g>
                ))}
              </svg>
            </div>

            <div className="pt-phone-stat" style={{ padding: '11px 13px', gap: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5, fontWeight: 800 }}>
                  <MapPin size={13} color="var(--accent-blue)" />
                  {pinDetails[activePinIdx].name}
                </span>
                <span className="pt-phone-mini-tag">{pinDetails[activePinIdx].tag}</span>
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {pinDetails[activePinIdx].sub} · Google &amp; Apple Maps
              </div>
            </div>
          </>
        )}

        {screen === 'logistics' && (
          <>
            <div className="pt-phone-list" style={{ padding: '12px 14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <span style={{ fontSize: 11.5, fontWeight: 800 }}>TAP Air · TP432</span>
                <span
                  className="pt-phone-mini-tag"
                  style={{ background: 'var(--accent-lime)', color: 'var(--text-on-accent)' }}
                >
                  On Time
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <div>
                  <div className="pt-heading" style={{ fontSize: 22 }}>LHR</div>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 700 }}>08:40 · T2</div>
                </div>
                <div className="pt-flight-track" aria-hidden="true">
                  <div className="pt-flight-track-line" />
                  <span className="pt-flight-plane">
                    <Plane size={14} strokeWidth={2.6} />
                  </span>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="pt-heading" style={{ fontSize: 22 }}>LIS</div>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 700 }}>11:25 · T1</div>
                </div>
              </div>
            </div>

            <div className="pt-phone-stat" style={{ padding: '11px 13px', gap: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="pt-phone-stat-label">Verified Stay</span>
                <CheckCircle2 size={13} color="var(--accent-lime)" strokeWidth={2.8} />
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 800 }}>AlmaLusa Baixa / Chiado</div>
              <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                Praça do Município 21, Lisbon · Check-in 15:00
              </div>
            </div>
          </>
        )}

        {screen === 'spend' && (
          <>
            <div className="pt-phone-list" style={{ padding: '12px 13px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span className="pt-phone-stat-label">Live Converter</span>
                <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 700 }}>
                  {activeCurrency.unit}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div className="pt-sim-money-box">
                  <span style={{ fontSize: 9, fontWeight: 800, color: 'var(--text-muted)' }}>EUR</span>
                  <strong style={{ fontSize: 15, fontVariantNumeric: 'tabular-nums' }}>{activeCurrency.local}</strong>
                </div>
                <span
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 8,
                    background: 'var(--accent-yellow)',
                    color: 'var(--text-on-accent)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <ArrowLeftRight size={12} strokeWidth={2.8} />
                </span>
                <div className="pt-sim-money-box">
                  <span style={{ fontSize: 9, fontWeight: 800, color: 'var(--text-muted)' }}>AUD</span>
                  <strong style={{ fontSize: 15, fontVariantNumeric: 'tabular-nums' }}>{activeCurrency.home}</strong>
                </div>
              </div>
            </div>

            <div className="pt-phone-list" style={{ padding: '11px 13px', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="pt-phone-stat-label">Group Split</span>
                <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-primary)' }}>€420 total</span>
              </div>
              {[
                { name: 'Alex', pct: 72, delta: '+$48' },
                { name: 'Sam', pct: 46, delta: '-$48' },
              ].map((row) => (
                <div key={row.name} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, width: 34 }}>{row.name}</span>
                  <div style={{ flex: 1, height: 7, borderRadius: 99, background: 'var(--bg-subtle)', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${row.pct}%`,
                        height: '100%',
                        borderRadius: 99,
                        background: row.delta.startsWith('+') ? 'var(--accent-lime)' : 'var(--accent-blue)',
                        transition: 'width 0.5s ease',
                      }}
                    />
                  </div>
                  <span style={{ fontSize: 10.5, fontWeight: 800, fontVariantNumeric: 'tabular-nums', width: 36, textAlign: 'right' }}>
                    {row.delta}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Simulated Mobile App Bottom Navigation */}
      <div className="pt-phone-nav" aria-label={interactive ? 'Preview tabs' : undefined}>
        <div className="pt-phone-nav-item" style={{ opacity: 0.65 }}>
          <Home size={13} strokeWidth={2.4} />
          <span>Home</span>
        </div>
        {navItems.map((item) => {
          const isActive = screen === item.id;
          return interactive && onSelectScreen ? (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectScreen(item.id)}
              className={`pt-phone-nav-item pt-phone-nav-btn ${isActive ? 'active' : ''}`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ) : (
            <div key={item.id} className={`pt-phone-nav-item ${isActive ? 'active' : ''}`}>
              {item.icon}
              <span>{item.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
