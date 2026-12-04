'use client';

import React, { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { ExternalLink, Layers, MapPin, Umbrella } from 'lucide-react';
import { PublicTrip } from '@/lib/types';
import { buildMapLinks } from '@/lib/countryMeta';
import type { MapPinItem } from './LeafletMapCanvas';

const LeafletMapCanvas = dynamic(() => import('./LeafletMapCanvas'), {
  ssr: false,
  loading: () => (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 12,
        fontWeight: 800,
        color: 'var(--text-muted)',
      }}
    >
      Loading interactive map...
    </div>
  ),
});

interface MapTabProps {
  trip: PublicTrip;
  isDark: boolean;
}

export default function MapTab({ trip, isDark }: MapTabProps) {
  const [filter, setFilter] = useState<'all' | 'rainSafe' | 'stays'>('all');
  const [selectedPin, setSelectedPin] = useState<MapPinItem | null>(null);
  const [useCustomEmbed, setUseCustomEmbed] = useState(Boolean(trip.customMapEmbedUrl));

  const pins = useMemo<MapPinItem[]>(() => {
    const out: MapPinItem[] = [];

    for (const stay of trip.stays) {
      if (typeof stay.lat === 'number' && typeof stay.lng === 'number') {
        out.push({
          id: stay.id,
          title: stay.name,
          subtitle: stay.address,
          category: 'stay',
          lat: stay.lat,
          lng: stay.lng,
          rainSafe: true,
          notes: stay.notes,
          kind: 'stay',
        });
      }
    }

    for (const stop of trip.itinerary) {
      if (typeof stop.lat === 'number' && typeof stop.lng === 'number') {
        out.push({
          id: stop.id,
          title: stop.title,
          subtitle: `${stop.date || 'Flexible'}${stop.area ? ` • ${stop.area}` : ''}`,
          category: stop.category,
          lat: stop.lat,
          lng: stop.lng,
          rainSafe: stop.rainSafe,
          notes: stop.notes,
          kind: 'stop',
        });
      }
    }

    return out;
  }, [trip.stays, trip.itinerary]);

  const filteredPins = useMemo(() => {
    if (filter === 'rainSafe') return pins.filter((p) => p.rainSafe);
    if (filter === 'stays') return pins.filter((p) => p.kind === 'stay');
    return pins;
  }, [pins, filter]);

  const pinLinks = selectedPin
    ? buildMapLinks(
        `${selectedPin.title} ${trip.destination.city}`,
        trip.destination.countryCode,
        selectedPin.lat,
        selectedPin.lng
      )
    : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Filter bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => {
            setUseCustomEmbed(false);
            setFilter('all');
          }}
          className={`pt-btn ${!useCustomEmbed && filter === 'all' ? 'pt-btn-blue' : ''}`}
          style={{ padding: '8px 12px', fontSize: 11 }}
        >
          All Pins ({pins.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setUseCustomEmbed(false);
            setFilter('rainSafe');
          }}
          className={`pt-btn ${!useCustomEmbed && filter === 'rainSafe' ? 'pt-btn-lime' : ''}`}
          style={{ padding: '8px 12px', fontSize: 11 }}
        >
          <Umbrella size={13} strokeWidth={2.8} /> Rain Safe
        </button>
        {trip.customMapEmbedUrl && (
          <button
            type="button"
            onClick={() => setUseCustomEmbed((v) => !v)}
            className={`pt-btn ${useCustomEmbed ? 'pt-btn-yellow' : ''}`}
            style={{ padding: '8px 12px', fontSize: 11 }}
          >
            <Layers size={13} strokeWidth={2.8} /> Custom Embed
          </button>
        )}
      </div>

      {/* Interactive Map Frame */}
      <div className="pt-card no-pad" style={{ height: 400, position: 'relative', overflow: 'hidden' }}>
        {useCustomEmbed && trip.customMapEmbedUrl ? (
          <iframe
            src={trip.customMapEmbedUrl}
            title={`${trip.title} Custom Map`}
            style={{ width: '100%', height: '100%', border: 'none' }}
            allow="geolocation"
          />
        ) : (
          <LeafletMapCanvas
            centerLat={trip.destination.lat}
            centerLng={trip.destination.lng}
            pins={filteredPins}
            isDark={isDark}
            onSelectPin={setSelectedPin}
          />
        )}
      </div>

      {/* Selected Pin Preview Card */}
      {selectedPin ? (
        <div className="pt-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <span className="pt-pill">{selectedPin.kind === 'stay' ? '🏠 Base Stay' : selectedPin.category}</span>
            <button
              type="button"
              onClick={() => setSelectedPin(null)}
              style={{ border: 'none', background: 'none', fontSize: 11, fontWeight: 800, color: 'var(--text-muted)' }}
            >
              DISMISS
            </button>
          </div>
          <h3 className="pt-heading" style={{ fontSize: 18, marginBottom: 4 }}>
            {selectedPin.title}
          </h3>
          <p style={{ margin: '0 0 10px', fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>
            {selectedPin.subtitle}
          </p>
          {selectedPin.notes && (
            <p style={{ margin: '0 0 12px', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {selectedPin.notes}
            </p>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {pinLinks.map((link, idx) => (
              <a
                key={link.label}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`pt-btn ${idx === 0 ? 'pt-btn-blue' : 'pt-btn-lime'}`}
                style={{ fontSize: 11 }}
              >
                {link.label} <ExternalLink size={12} strokeWidth={2.8} />
              </a>
            ))}
          </div>
        </div>
      ) : (
        <div className="pt-card" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 10 }}>
          <MapPin size={18} color="var(--accent-pink)" strokeWidth={2.8} />
          <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-secondary)' }}>
            Tap any pin on the map for details and one-tap navigation in{' '}
            {trip.destination.countryCode === 'KR' ? 'Google or Naver Maps' : 'Google or Apple Maps'}.
          </span>
        </div>
      )}
    </div>
  );
}
