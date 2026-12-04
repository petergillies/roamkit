'use client';

import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Cloud,
  ExternalLink,
  Lightbulb,
  Loader2,
  MapPin,
  Plus,
  Trash2,
  Umbrella,
  X,
} from 'lucide-react';
import { ItineraryStop, PublicTrip } from '@/lib/types';
import { buildMapLinks } from '@/lib/countryMeta';

interface ItineraryTabProps {
  trip: PublicTrip;
  onSaveItinerary: (next: ItineraryStop[]) => Promise<void>;
}

const CATEGORIES: ItineraryStop['category'][] = [
  'food',
  'sight',
  'drink',
  'shop',
  'transit',
  'stay',
  'other',
];

export default function ItineraryTab({ trip, onSaveItinerary }: ItineraryTabProps) {
  const [isRaining, setIsRaining] = useState(false);
  const [infoStop, setInfoStop] = useState<ItineraryStop | null>(null);
  const [infoContent, setInfoContent] = useState('');
  const [loadingInfo, setLoadingInfo] = useState(false);

  // Add / Edit modal
  const [showAdd, setShowAdd] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');
  const [newArea, setNewArea] = useState('');
  const [newCategory, setNewCategory] = useState<ItineraryStop['category']>('food');
  const [newNotes, setNewNotes] = useState('');
  const [newRainSafe, setNewRainSafe] = useState(true);
  const [saving, setSaving] = useState(false);

  const { groups, tabs } = useMemo(() => {
    const map: Record<string, ItineraryStop[]> = {};
    const sorted = [...trip.itinerary].sort((a, b) => {
      const da = a.date?.trim() || 'zzzz';
      const db = b.date?.trim() || 'zzzz';
      if (da !== db) return da.localeCompare(db);
      return (a.time || '').localeCompare(b.time || '');
    });

    for (const item of sorted) {
      const key = item.date && item.date.trim() !== '' ? item.date.trim() : 'Flexible';
      if (!map[key]) map[key] = [];
      map[key].push(item);
    }

    const keys = Object.keys(map);
    if (!keys.includes('Flexible')) keys.push('Flexible');
    return { groups: map, tabs: keys };
  }, [trip.itinerary]);

  const [selectedDay, setSelectedDay] = useState<string>(() => tabs[0] || 'Flexible');
  const activeKey = tabs.includes(selectedDay) ? selectedDay : tabs[0] || 'Flexible';
  const stops = groups[activeKey] || [];

  const formatTabLabel = (key: string) => {
    if (key === 'Flexible') return '💡 Ideas';
    const d = new Date(`${key}T12:00:00Z`);
    if (isNaN(d.getTime())) return key;
    return d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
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

  const handleAddStop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || saving) return;
    setSaving(true);
    try {
      let lat: number | undefined;
      let lng: number | undefined;

      // Best-effort geocode so the stop automatically shows up on the interactive Map tab
      const geoQuery = `${newTitle.trim()} ${newArea.trim()} ${trip.destination.city} ${trip.destination.country}`;
      const geoRes = await fetch(`/api/geocode?mode=place&q=${encodeURIComponent(geoQuery)}`).catch(() => null);
      if (geoRes?.ok) {
        const geoData = await geoRes.json();
        if (geoData.results?.[0]) {
          lat = geoData.results[0].lat;
          lng = geoData.results[0].lng;
        }
      }

      const stop: ItineraryStop = {
        id: `stop-${Date.now().toString(36)}`,
        date: newDate.trim(),
        time: newTime.trim() || (newDate.trim() ? 'TBD' : 'Flexible'),
        title: newTitle.trim(),
        area: newArea.trim() || trip.destination.city,
        category: newCategory,
        notes: newNotes.trim(),
        rainSafe: newRainSafe,
        lat,
        lng,
        externalLinks: buildMapLinks(
          `${newTitle.trim()} ${newArea.trim() || trip.destination.city}`,
          trip.destination.countryCode,
          lat,
          lng
        ),
      };

      await onSaveItinerary([...trip.itinerary, stop]);
      setSelectedDay(stop.date || 'Flexible');
      setNewTitle('');
      setNewTime('');
      setNewArea('');
      setNewNotes('');
      setShowAdd(false);
    } finally {
      setSaving(false);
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
      {/* Sticky Day Strip + Rain Toggle + Add Stop */}
      <div
        className="pt-card"
        style={{
          padding: 12,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div className="no-scrollbar" style={{ display: 'flex', gap: 8, overflowX: 'auto', flex: 1, paddingBottom: 2 }}>
            {tabs.map((key) => {
              const active = key === activeKey;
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
                  {formatTabLabel(key)}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setIsRaining((r) => !r)}
            className={`pt-btn pt-btn-icon ${isRaining ? 'pt-btn-pink' : 'pt-btn-lime'}`}
            title={isRaining ? 'Rain Plan ON — highlighting indoor spots' : 'Toggle Rain Plan filter'}
          >
            {isRaining ? <Umbrella size={17} strokeWidth={2.8} /> : <Cloud size={17} strokeWidth={2.8} />}
          </button>

          <button
            type="button"
            onClick={() => {
              setNewDate(activeKey === 'Flexible' ? '' : activeKey);
              setShowAdd(true);
            }}
            className="pt-btn pt-btn-icon pt-btn-yellow"
            title="Add stop"
          >
            <Plus size={18} strokeWidth={3} />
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
            <span>☔ RAIN MODE ACTIVE — Highlighting indoor & covered spots</span>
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
                    <span className="pt-pill">{stop.category}</span>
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

                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      onClick={() => handleOpenInfo(stop)}
                      className="pt-btn pt-btn-yellow pt-btn-icon"
                      style={{ width: 34, height: 34 }}
                      title="Local knowledge & AI tips"
                    >
                      <Lightbulb size={15} strokeWidth={2.8} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(stop.id)}
                      className="pt-btn pt-btn-icon"
                      style={{ width: 34, height: 34, color: 'var(--text-muted)' }}
                      title="Remove stop"
                    >
                      <Trash2 size={14} strokeWidth={2.5} />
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
        <div className="pt-card" style={{ textAlign: 'center', padding: '40px 20px' }}>
          <Calendar size={36} style={{ opacity: 0.25, marginBottom: 10 }} />
          <p style={{ margin: '0 0 14px', fontSize: 13, fontWeight: 700, color: 'var(--text-muted)' }}>
            No stops yet for {formatTabLabel(activeKey)}.
          </p>
          <button
            type="button"
            onClick={() => {
              setNewDate(activeKey === 'Flexible' ? '' : activeKey);
              setShowAdd(true);
            }}
            className="pt-btn pt-btn-primary"
          >
            <Plus size={15} strokeWidth={3} /> Add First Stop
          </button>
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

      {/* Add Stop Modal */}
      {showAdd && (
        <div className="pt-modal-backdrop" onClick={() => setShowAdd(false)} role="dialog" aria-modal="true">
          <form className="pt-modal" onClick={(e) => e.stopPropagation()} onSubmit={handleAddStop}>
            <div className="pt-modal-header" style={{ background: 'var(--accent-lime)', color: 'var(--text-on-accent)' }}>
              <h3 className="pt-heading" style={{ fontSize: 18, color: 'inherit' }}>
                Add Itinerary Stop
              </h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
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
                  <label className="pt-label">Date (blank = Flexible)</label>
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
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c.toUpperCase()}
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
                {saving ? 'Geocoding & Saving...' : 'Save to Plan & Map'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
