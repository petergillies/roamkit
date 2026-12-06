'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Cloud,
  ExternalLink,
  Lightbulb,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Umbrella,
  X,
} from 'lucide-react';
import { ItineraryStop, PublicTrip } from '@/lib/types';
import { buildMapLinks } from '@/lib/countryMeta';

interface ItineraryTabProps {
  trip: PublicTrip;
  onSaveItinerary: (next: ItineraryStop[]) => Promise<void>;
  onTripUpdated: (nextTrip: PublicTrip) => void;
}

const STOP_CATEGORIES: { value: ItineraryStop['category']; label: string }[] = [
  { value: 'activity', label: 'Activity & Experience' },
  { value: 'food', label: 'Food & Drink' },
  { value: 'sight', label: 'Sightseeing & Culture' },
  { value: 'nature', label: 'Beach & Outdoors' },
  { value: 'relax', label: 'Relax & Leisure' },
  { value: 'entertainment', label: 'Entertainment & Nightlife' },
  { value: 'shop', label: 'Shopping & Markets' },
  { value: 'transit', label: 'Travel & Transit' },
  { value: 'stay', label: 'Accommodation' },
  { value: 'other', label: 'General' },
];

const CATEGORY_LABELS: Record<string, string> = {
  activity: 'Activity & Experience',
  food: 'Food & Drink',
  drink: 'Food & Drink',
  sight: 'Sightseeing & Culture',
  nature: 'Beach & Outdoors',
  relax: 'Relax & Leisure',
  entertainment: 'Entertainment & Nightlife',
  shop: 'Shopping & Markets',
  transit: 'Travel & Transit',
  stay: 'Accommodation',
  other: 'General',
};

function getCategoryLabel(cat: string): string {
  return CATEGORY_LABELS[cat] || 'General';
}

function normalizeIsoDate(raw?: string): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'Flexible') return '';
  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  const parsed = new Date(trimmed);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return '';
}

function buildTripDateRange(startDate?: string, endDate?: string, maxDays = 31): string[] {
  const startIso = normalizeIsoDate(startDate);
  const endIso = normalizeIsoDate(endDate);
  if (!startIso) return [];
  const start = new Date(`${startIso}T12:00:00Z`);
  const end = endIso ? new Date(`${endIso}T12:00:00Z`) : start;
  if (isNaN(start.getTime())) return [];
  const out: string[] = [];
  const cur = new Date(start);
  while (cur <= end && out.length < maxDays) {
    out.push(cur.toISOString().slice(0, 10));
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return out;
}

const QUICK_VIBES = [
  'Street Food & Markets',
  'Local Bars & Nightlife',
  'Coffee & Cafes',
  'History & Culture',
  'Hidden Gems',
  'Art & Architecture',
  'Shopping & Vinyl',
  'Nature & Walks',
];

export default function ItineraryTab({
  trip,
  onSaveItinerary,
  onTripUpdated,
}: ItineraryTabProps) {
  const [isRaining, setIsRaining] = useState(false);
  const [infoStop, setInfoStop] = useState<ItineraryStop | null>(null);
  const [infoContent, setInfoContent] = useState('');
  const [loadingInfo, setLoadingInfo] = useState(false);
  const dayStripRef = useRef<HTMLDivElement>(null);

  // Add / Edit stop modal
  const [showEditor, setShowEditor] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');
  const [newArea, setNewArea] = useState('');
  const [newCategory, setNewCategory] = useState<ItineraryStop['category']>('activity');
  const [newNotes, setNewNotes] = useState('');
  const [newRainSafe, setNewRainSafe] = useState(true);
  const [saving, setSaving] = useState(false);

  // In-app AI Plan / Paste Notes modal
  const [showAiBuilder, setShowAiBuilder] = useState(false);
  const [aiMode, setAiMode] = useState<'generate' | 'import'>('generate');
  const [aiVibes, setAiVibes] = useState<string[]>(['Street Food & Markets', 'Hidden Gems']);
  const [aiPace, setAiPace] = useState<'relaxed' | 'balanced' | 'packed'>('balanced');
  const [aiNotes, setAiNotes] = useState('');
  const [aiReplace, setAiReplace] = useState(false);
  const [aiRunning, setAiRunning] = useState(false);
  const [aiMessage, setAiMessage] = useState('');

  const { groups, tabs } = useMemo(() => {
    const map: Record<string, ItineraryStop[]> = {};

    // Seed every trip date so empty days are still selectable and pre-populate cleanly
    for (const dayIso of buildTripDateRange(trip.startDate, trip.endDate)) {
      map[dayIso] = [];
    }

    const sorted = [...trip.itinerary].sort((a, b) => {
      const da = normalizeIsoDate(a.date) || 'zzzz';
      const db = normalizeIsoDate(b.date) || 'zzzz';
      if (da !== db) return da.localeCompare(db);
      return (a.time || '').localeCompare(b.time || '');
    });

    for (const item of sorted) {
      const normalized = normalizeIsoDate(item.date);
      const key = normalized || 'Flexible';
      if (!map[key]) map[key] = [];
      map[key].push(item);
    }

    const datedKeys = Object.keys(map)
      .filter((k) => k !== 'Flexible')
      .sort((a, b) => a.localeCompare(b));

    const keys = [...datedKeys, 'Flexible'];
    return { groups: map, tabs: keys };
  }, [trip.itinerary, trip.startDate, trip.endDate]);

  const [selectedDay, setSelectedDay] = useState<string>(() => tabs[0] || 'Flexible');
  const activeKey = tabs.includes(selectedDay) ? selectedDay : tabs[0] || 'Flexible';
  const stops = groups[activeKey] || [];

  const formatTabLabel = (key: string) => {
    if (key === 'Flexible') return '💡 Ideas';
    const d = new Date(`${key}T12:00:00Z`);
    if (isNaN(d.getTime())) return key;
    return d.toLocaleDateString('en-US', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    });
  };

  const openAddModal = () => {
    setEditingId(null);
    setNewTitle('');
    // Always pre-populate strict YYYY-MM-DD from the active date tab (or blank when on Ideas)
    setNewDate(activeKey === 'Flexible' ? '' : normalizeIsoDate(activeKey));
    setNewTime('');
    setNewArea('');
    setNewCategory('activity');
    setNewNotes('');
    setNewRainSafe(true);
    setShowEditor(true);
  };

  const openEditModal = (stop: ItineraryStop) => {
    setEditingId(stop.id);
    setNewTitle(stop.title);
    setNewDate(normalizeIsoDate(stop.date));
    setNewTime(stop.time || '');
    setNewArea(stop.area || '');
    setNewCategory(stop.category === 'drink' ? 'food' : stop.category);
    setNewNotes(stop.notes || '');
    setNewRainSafe(stop.rainSafe);
    setShowEditor(true);
  };

  const handleOpenInfo = async (stop: ItineraryStop) => {
    setInfoStop(stop);
    setInfoContent(stop.cachedAiBlurb || '');
    if (stop.cachedAiBlurb) return;

    setLoadingInfo(true);
    try {
      const res = await fetch('/api/ai/place-info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: trip.slug,
          stopId: stop.id,
          title: stop.title,
          area: stop.area,
        }),
      });
      const data = await res.json();
      setInfoContent(data.content || 'No additional info available.');
    } catch {
      setInfoContent('Could not load local knowledge right now.');
    } finally {
      setLoadingInfo(false);
    }
  };

  const handleSaveStop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || saving) return;
    setSaving(true);
    try {
      const existing = editingId ? trip.itinerary.find((s) => s.id === editingId) : undefined;
      let lat = existing?.lat;
      let lng = existing?.lng;

      // Geocode on new stops or when title/area changed
      if (!existing || existing.title !== newTitle.trim() || existing.area !== newArea.trim()) {
        const geoQuery = `${newTitle.trim()} ${newArea.trim()} ${trip.destination.city} ${trip.destination.country}`;
        const geoRes = await fetch(`/api/geocode?mode=place&q=${encodeURIComponent(geoQuery)}`).catch(() => null);
        if (geoRes?.ok) {
          const geoData = await geoRes.json();
          if (geoData.results?.[0]) {
            lat = geoData.results[0].lat;
            lng = geoData.results[0].lng;
          }
        }
      }

      const stop: ItineraryStop = {
        id: existing?.id || `stop-${Date.now().toString(36)}`,
        date: newDate.trim(),
        time: newTime.trim() || (newDate.trim() ? 'TBD' : 'Flexible'),
        title: newTitle.trim(),
        area: newArea.trim() || trip.destination.city,
        category: newCategory,
        notes: newNotes.trim(),
        rainSafe: newRainSafe,
        lat,
        lng,
        cachedAiBlurb: existing?.cachedAiBlurb,
        externalLinks: buildMapLinks(
          `${newTitle.trim()} ${newArea.trim() || trip.destination.city}`,
          trip.destination.countryCode,
          lat,
          lng
        ),
      };

      const nextList = existing
        ? trip.itinerary.map((s) => (s.id === existing.id ? stop : s))
        : [...trip.itinerary, stop];

      await onSaveItinerary(nextList);
      setSelectedDay(stop.date || 'Flexible');
      setShowEditor(false);
    } finally {
      setSaving(false);
    }
  };

  const handleRunAiBuilder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (aiRunning) return;
    setAiRunning(true);
    setAiMessage('');
    try {
      const res = await fetch('/api/ai/itinerary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: trip.slug,
          mode: aiMode,
          vibes: aiVibes,
          pace: aiPace,
          notes: aiNotes,
          replace: aiReplace,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiMessage(data.error || 'Could not update itinerary.');
        return;
      }
      if (data.trip) {
        onTripUpdated(data.trip);
        const firstDated = data.trip.itinerary.find((s: ItineraryStop) => s.date);
        if (firstDated?.date) setSelectedDay(firstDated.date);
      }
      if (data.warning) {
        setAiMessage(`Added ${data.addedCount} stops using fallback (AI note: ${data.warning.slice(0, 90)})`);
      } else {
        setAiNotes('');
        setShowAiBuilder(false);
      }
    } catch {
      setAiMessage('Network error while generating itinerary.');
    } finally {
      setAiRunning(false);
    }
  };

  const handleDelete = async (id: string) => {
    await onSaveItinerary(trip.itinerary.filter((s) => s.id !== id));
  };

  const handleToggleRainSafe = async (id: string) => {
    await onSaveItinerary(
      trip.itinerary.map((s) => (s.id === id ? { ...s, rainSafe: !s.rainSafe } : s))
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Clear Action Bar: Add Stop + AI Plan / Import + Rain Toggle */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8 }}>
        <button type="button" onClick={openAddModal} className="pt-btn pt-btn-yellow" style={{ fontSize: 11 }}>
          <Plus size={15} strokeWidth={3} /> Add Stop
        </button>
        <button
          type="button"
          onClick={() => {
            setAiMessage('');
            setShowAiBuilder(true);
          }}
          className="pt-btn pt-btn-lime"
          style={{ fontSize: 11 }}
        >
          <Sparkles size={14} strokeWidth={2.8} /> AI Plan / Import
        </button>
        <button
          type="button"
          onClick={() => setIsRaining((r) => !r)}
          className={`pt-btn pt-btn-icon ${isRaining ? 'pt-btn-pink' : ''}`}
          title={isRaining ? 'Rain Plan ON — highlighting indoor spots' : 'Toggle Rain Plan filter'}
          aria-label="Toggle Rain Mode"
        >
          {isRaining ? <Umbrella size={17} strokeWidth={2.8} /> : <Cloud size={17} strokeWidth={2.8} />}
        </button>
      </div>

      {/* Day Tabs Strip (with PC scroll arrows + mouse-wheel support) */}
      <div className="pt-card" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            onClick={() => dayStripRef.current?.scrollBy({ left: -170, behavior: 'smooth' })}
            className="pt-btn pt-btn-icon"
            style={{ width: 30, height: 32, flexShrink: 0 }}
            aria-label="Scroll days left"
            title="Scroll days left"
          >
            <ChevronLeft size={16} strokeWidth={3} />
          </button>

          <div
            ref={dayStripRef}
            onWheel={(e) => {
              if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && dayStripRef.current) {
                dayStripRef.current.scrollLeft += e.deltaY;
              }
            }}
            className="no-scrollbar"
            style={{ display: 'flex', gap: 8, overflowX: 'auto', flex: 1, paddingBottom: 2, paddingRight: 4 }}
          >
            {tabs.map((key) => {
              const active = key === activeKey;
              const count = (groups[key] || []).length;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedDay(key)}
                  className={`pt-btn ${active ? 'pt-btn-blue' : ''}`}
                  style={{
                    flexShrink: 0,
                    padding: '8px 12px',
                    fontSize: 11,
                    opacity: active ? 1 : 0.72,
                  }}
                >
                  {formatTabLabel(key)} ({count})
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => dayStripRef.current?.scrollBy({ left: 170, behavior: 'smooth' })}
            className="pt-btn pt-btn-icon"
            style={{ width: 30, height: 32, flexShrink: 0 }}
            aria-label="Scroll days right"
            title="Scroll days right"
          >
            <ChevronRight size={16} strokeWidth={3} />
          </button>
        </div>

        {isRaining && (
          <div
            style={{
              fontSize: 11,
              fontWeight: 800,
              padding: '6px 10px',
              borderRadius: 8,
              background: 'var(--accent-pink)',
              color: 'var(--text-on-accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span>☔ RAIN MODE ACTIVE — Highlighting indoor &amp; covered spots</span>
            <button
              type="button"
              onClick={() => setIsRaining(false)}
              style={{ border: 'none', background: 'none', fontWeight: 900, color: 'inherit', fontSize: 11 }}
            >
              CLEAR
            </button>
          </div>
        )}
      </div>

      {/* Itinerary Cards */}
      {stops.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {stops.map((stop) => {
            const dimmed = isRaining && !stop.rainSafe;
            const links =
              stop.externalLinks && stop.externalLinks.length > 0
                ? stop.externalLinks
                : buildMapLinks(
                    `${stop.title} ${stop.area || trip.destination.city}`,
                    trip.destination.countryCode,
                    stop.lat,
                    stop.lng
                  );

            return (
              <article
                key={stop.id}
                className="pt-card"
                style={{
                  opacity: dimmed ? 0.38 : 1,
                  filter: dimmed ? 'grayscale(0.9)' : 'none',
                  borderColor: isRaining && stop.rainSafe ? 'var(--accent-lime)' : undefined,
                  borderWidth: isRaining && stop.rainSafe ? 3 : undefined,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span
                      style={{
                        background: '#111111',
                        color: '#ffffff',
                        fontSize: 10,
                        fontWeight: 800,
                        padding: '4px 9px',
                        borderRadius: 7,
                        letterSpacing: '0.08em',
                        textTransform: 'uppercase',
                      }}
                    >
                      {stop.time || 'FLEXIBLE'}
                    </span>
                    <span className="pt-pill">{getCategoryLabel(stop.category)}</span>
                    <button
                      type="button"
                      onClick={() => handleToggleRainSafe(stop.id)}
                      className="pt-pill"
                      style={{
                        background: stop.rainSafe ? 'var(--accent-lime)' : 'var(--bg-subtle)',
                        color: stop.rainSafe ? '#111111' : 'var(--text-muted)',
                      }}
                      title="Toggle Rain-Safe badge"
                    >
                      <Umbrella size={11} strokeWidth={3} />
                      {stop.rainSafe ? 'Rain Safe' : 'Outdoor'}
                    </button>
                  </div>

                  <div style={{ display: 'flex', gap: 5 }}>
                    <button
                      type="button"
                      onClick={() => handleOpenInfo(stop)}
                      className="pt-btn pt-btn-yellow pt-btn-icon"
                      style={{ width: 32, height: 32 }}
                      title="Local knowledge & AI tips"
                    >
                      <Lightbulb size={14} strokeWidth={2.8} />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(stop)}
                      className="pt-btn pt-btn-icon"
                      style={{ width: 32, height: 32 }}
                      title="Edit stop"
                    >
                      <Pencil size={13} strokeWidth={2.6} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(stop.id)}
                      className="pt-btn pt-btn-icon"
                      style={{ width: 32, height: 32, color: 'var(--text-muted)' }}
                      title="Remove stop"
                    >
                      <Trash2 size={13} strokeWidth={2.5} />
                    </button>
                  </div>
                </div>

                <h3 className="pt-heading" style={{ fontSize: 19, marginBottom: 6 }}>
                  {stop.title}
                </h3>

                {stop.area && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                      fontSize: 12,
                      fontWeight: 700,
                      color: 'var(--text-muted)',
                      marginBottom: stop.notes ? 12 : 14,
                    }}
                  >
                    <MapPin size={13} color="var(--accent-pink)" strokeWidth={2.8} />
                    <span>{stop.area}</span>
                  </div>
                )}

                {stop.notes && (
                  <p
                    style={{
                      margin: '0 0 14px',
                      padding: '10px 12px',
                      borderRadius: 10,
                      background: 'var(--bg-subtle)',
                      fontSize: 12.5,
                      fontWeight: 600,
                      lineHeight: 1.5,
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {stop.notes}
                  </p>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(links.length, 2)}, 1fr)`, gap: 8 }}>
                  {links.slice(0, 2).map((link, idx) => (
                    <a
                      key={link.label}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`pt-btn ${idx === 0 ? 'pt-btn-blue' : 'pt-btn-lime'}`}
                      style={{ padding: '10px 10px', fontSize: 11 }}
                    >
                      {link.label} <ExternalLink size={12} strokeWidth={2.8} />
                    </a>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="pt-card" style={{ textAlign: 'center', padding: '36px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <Calendar size={34} style={{ opacity: 0.25 }} />
          <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: 'var(--text-muted)' }}>
            No stops yet for {formatTabLabel(activeKey)}.
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button type="button" onClick={() => setShowAiBuilder(true)} className="pt-btn pt-btn-lime">
              <Sparkles size={14} /> Auto-Generate Plan
            </button>
            <button type="button" onClick={openAddModal} className="pt-btn pt-btn-yellow">
              <Plus size={14} strokeWidth={3} /> Add Stop Manually
            </button>
          </div>
        </div>
      )}

      {/* Local Knowledge Modal */}
      {infoStop && (
        <div className="pt-modal-backdrop" onClick={() => setInfoStop(null)} role="dialog" aria-modal="true">
          <div className="pt-modal" onClick={(e) => e.stopPropagation()}>
            <div className="pt-modal-header" style={{ background: 'var(--accent-yellow)', color: '#111111' }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.1em', opacity: 0.7 }}>
                  LOCAL KNOWLEDGE
                </div>
                <h3 className="pt-heading" style={{ fontSize: 18, color: '#111111' }}>
                  {infoStop.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInfoStop(null)}
                className="pt-btn pt-btn-icon"
                style={{ background: '#ffffff', color: '#111111' }}
              >
                <X size={18} strokeWidth={3} />
              </button>
            </div>
            <div className="pt-modal-body">
              {loadingInfo ? (
                <div style={{ padding: '36px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                  <Loader2 size={28} className="pt-spin" />
                  <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    Fetching local tips...
                  </span>
                </div>
              ) : (
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.65, whiteSpace: 'pre-wrap', fontWeight: 500 }}>
                  {infoContent}
                </p>
              )}
            </div>
            <div className="pt-modal-footer">
              <button type="button" onClick={() => setInfoStop(null)} className="pt-btn pt-btn-dark" style={{ width: '100%' }}>
                Got It
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Stop Modal */}
      {showEditor && (
        <div className="pt-modal-backdrop" onClick={() => setShowEditor(false)} role="dialog" aria-modal="true">
          <form className="pt-modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSaveStop}>
            <div className="pt-modal-header" style={{ background: 'var(--accent-yellow)', color: '#111111' }}>
              <h3 className="pt-heading" style={{ fontSize: 18, color: '#111111' }}>
                {editingId ? 'Edit Stop' : 'Add Itinerary Stop'}
              </h3>
              <button
                type="button"
                onClick={() => setShowEditor(false)}
                className="pt-btn pt-btn-icon"
                style={{ background: '#ffffff', color: '#111111' }}
              >
                <X size={18} strokeWidth={3} />
              </button>
            </div>
            <div className="pt-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label className="pt-label">Place or Activity *</label>
                <input
                  className="pt-input"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Tsukiji Outer Market, Cocktail Bar..."
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="pt-label">Date (blank = 💡 Ideas)</label>
                  <input
                    type="date"
                    className="pt-input"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                  />
                </div>
                <div>
                  <label className="pt-label">Time / Window</label>
                  <input
                    className="pt-input"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    placeholder="19:30 or Evening"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="pt-label">Area / Neighborhood</label>
                  <input
                    className="pt-input"
                    value={newArea}
                    onChange={(e) => setNewArea(e.target.value)}
                    placeholder={`e.g. ${trip.destination.city} Center`}
                  />
                </div>
                <div>
                  <label className="pt-label">Category</label>
                  <select
                    className="pt-select"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as ItineraryStop['category'])}
                  >
                    {STOP_CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="pt-label">Notes / Tips</label>
                <textarea
                  className="pt-textarea"
                  rows={2}
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="What to order, booking code, opening hours..."
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={newRainSafe}
                  onChange={(e) => setNewRainSafe(e.target.checked)}
                />
                Rain-safe / indoor activity
              </label>
            </div>
            <div className="pt-modal-footer">
              <button type="submit" disabled={saving} className="pt-btn pt-btn-primary" style={{ width: '100%' }}>
                {saving ? 'Geocoding & Saving...' : editingId ? 'Save Changes' : 'Save to Plan & Map'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* AI Plan Generator / Notes Importer Modal */}
      {showAiBuilder && (
        <div className="pt-modal-backdrop" onClick={() => setShowAiBuilder(false)} role="dialog" aria-modal="true">
          <form className="pt-modal" onClick={(e) => e.stopPropagation()} onSubmit={handleRunAiBuilder}>
            <div className="pt-modal-header" style={{ background: 'var(--accent-lime)', color: 'var(--text-on-accent)' }}>
              <h3 className="pt-heading" style={{ fontSize: 18, color: 'inherit' }}>
                ✨ Build or Import Itinerary
              </h3>
              <button
                type="button"
                onClick={() => setShowAiBuilder(false)}
                className="pt-btn pt-btn-icon"
                style={{ background: '#ffffff', color: '#111111' }}
              >
                <X size={18} strokeWidth={3} />
              </button>
            </div>

            <div className="pt-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setAiMode('generate')}
                  className={`pt-btn ${aiMode === 'generate' ? 'pt-btn-blue' : ''}`}
                  style={{ fontSize: 11, padding: '10px 8px' }}
                >
                  ✨ AI Starter Plan
                </button>
                <button
                  type="button"
                  onClick={() => setAiMode('import')}
                  className={`pt-btn ${aiMode === 'import' ? 'pt-btn-blue' : ''}`}
                  style={{ fontSize: 11, padding: '10px 8px' }}
                >
                  📋 Paste Notes
                </button>
              </div>

              {aiMode === 'generate' ? (
                <>
                  <div>
                    <label className="pt-label">Pick Vibes for {trip.destination.city}</label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {QUICK_VIBES.map((v) => {
                        const active = aiVibes.includes(v);
                        return (
                          <button
                            key={v}
                            type="button"
                            onClick={() =>
                              setAiVibes((prev) =>
                                prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v]
                              )
                            }
                            className={`pt-btn ${active ? 'pt-btn-lime' : ''}`}
                            style={{ padding: '6px 10px', fontSize: 10.5 }}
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
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                      {(['relaxed', 'balanced', 'packed'] as const).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setAiPace(p)}
                          className={`pt-btn ${aiPace === p ? 'pt-btn-yellow' : ''}`}
                          style={{ padding: '8px 6px', fontSize: 10.5 }}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="pt-label">Special Requests or Must-Dos (Optional)</label>
                    <textarea
                      className="pt-textarea"
                      rows={3}
                      value={aiNotes}
                      onChange={(e) => setAiNotes(e.target.value)}
                      placeholder="e.g. Local food markets, scenic day trips, great coffee spots, avoid tourist traps..."
                    />
                  </div>
                </>
              ) : (
                <div>
                  <label className="pt-label">Paste Rough Notes / Group Chat List *</label>
                  <textarea
                    className="pt-textarea"
                    rows={6}
                    value={aiNotes}
                    onChange={(e) => setAiNotes(e.target.value)}
                    placeholder={`Paste one stop per line or messy chat notes:\n- Day 1: Food market & rooftop drinks\n- Vinyl shops in the afternoon\n- Indoor art museum (rain backup)`}
                    required
                  />
                </div>
              )}

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={aiReplace}
                  onChange={(e) => setAiReplace(e.target.checked)}
                />
                Replace existing stops (unchecked appends to your current plan)
              </label>

              {aiMessage && (
                <div style={{ fontSize: 12, fontWeight: 800, color: '#dc2626' }}>{aiMessage}</div>
              )}
            </div>

            <div className="pt-modal-footer">
              <button type="submit" disabled={aiRunning} className="pt-btn pt-btn-primary" style={{ width: '100%' }}>
                {aiRunning ? (
                  <>
                    <Loader2 size={15} className="pt-spin" /> Building Your Plan...
                  </>
                ) : aiMode === 'generate' ? (
                  'Generate Rough Itinerary & Map Pins'
                ) : (
                  'Import Notes into Itinerary'
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
