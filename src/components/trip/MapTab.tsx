'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, Layers, MapPin, Umbrella } from 'lucide-react';
import { PublicTrip } from '@/lib/types';
import { buildMapLinks } from '@/lib/countryMeta';

interface MapTabProps {
  trip: PublicTrip;
  isDark: boolean;
}

interface MapPinItem {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  lat: number;
  lng: number;
  rainSafe?: boolean;
  notes?: string;
  kind: 'stay' | 'stop';
}

export default function MapTab({ trip, isDark }: MapTabProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<import('leaflet').Map | null>(null);
  const markersRef = useRef<import('leaflet').LayerGroup | null>(null);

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

  useEffect(() => {
    if (useCustomEmbed || !mapContainerRef.current) return;
    let cancelled = false;

    (async () => {
      const L = (await import('leaflet')).default;
      if (cancelled || !mapContainerRef.current) return;

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      const map = L.map(mapContainerRef.current, {
        center: [trip.destination.lat, trip.destination.lng],
        zoom: 12,
        zoomControl: false,
      });

      const tileUrl = isDark
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

      L.tileLayer(tileUrl, {
        attribution: '&copy; OpenStreetMap &copy; CARTO',
        maxZoom: 19,
      }).addTo(map);

      const group = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
      markersRef.current = group;

      const bounds: [number, number][] = [];

      filteredPins.forEach((pin) => {
        const bg =
          pin.kind === 'stay'
            ? '#F472B6'
            : pin.category === 'food' || pin.category === 'drink'
            ? '#FDE047'
            : '#A3E635';

        const icon = L.divIcon({
          className: 'pt-custom-pin',
          html: `<div style="width:28px;height:28px;border-radius:999px;background:${bg};border:2.5px solid #111;box-shadow:2px 2px 0 #111;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:900;color:#111;">${pin.kind === 'stay' ? '🏠' : '📍'}</div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });

        const marker = L.marker([pin.lat, pin.lng], { icon }).addTo(group);
        marker.on('click', () => setSelectedPin(pin));
        bounds.push([pin.lat, pin.lng]);
      });

      if (bounds.length > 1) {
        map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
      } else if (bounds.length === 1) {
        map.setView(bounds[0], 14);
      }
    })();

    return () => {
      cancelled = true;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [filteredPins, isDark, trip.destination.lat, trip.destination.lng, useCustomEmbed]);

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
          <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />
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
