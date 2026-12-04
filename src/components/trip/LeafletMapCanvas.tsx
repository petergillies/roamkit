'use client';

import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

export interface MapPinItem {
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

interface LeafletMapCanvasProps {
  centerLat: number;
  centerLng: number;
  pins: MapPinItem[];
  isDark: boolean;
  onSelectPin: (pin: MapPinItem) => void;
}

export default function LeafletMapCanvas({
  centerLat,
  centerLng,
  pins,
  isDark,
  onSelectPin,
}: LeafletMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const onSelectRef = useRef(onSelectPin);
  onSelectRef.current = onSelectPin;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const map = L.map(el, {
      center: [centerLat, centerLng],
      zoom: 12,
      zoomControl: true,
    });
    mapRef.current = map;

    const tileUrl = isDark
      ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
      : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

    L.tileLayer(tileUrl, {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      maxZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    const bounds: [number, number][] = [];

    for (const pin of pins) {
      const bg =
        pin.kind === 'stay'
          ? '#F472B6'
          : pin.category === 'food' || pin.category === 'drink'
          ? '#FDE047'
          : '#A3E635';

      const icon = L.divIcon({
        className: 'pt-custom-pin',
        html: `<div style="width:30px;height:30px;border-radius:999px;background:${bg};border:2.5px solid #111;box-shadow:2px 2px 0 #111;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:900;color:#111;cursor:pointer;">${pin.kind === 'stay' ? '🏠' : '📍'}</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      });

      const marker = L.marker([pin.lat, pin.lng], { icon }).addTo(layerGroup);
      marker.on('click', () => onSelectRef.current(pin));
      bounds.push([pin.lat, pin.lng]);
    }

    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
    } else if (bounds.length === 1) {
      map.setView(bounds[0], 14);
    }

    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 100);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
    };
  }, [centerLat, centerLng, pins, isDark]);

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: '100%',
        minHeight: 400,
        background: isDark ? '#181c24' : '#e6ecf2',
      }}
    />
  );
}
