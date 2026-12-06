'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Loader2, MapPin } from 'lucide-react';

export interface AddressSuggestion {
  label: string;
  name: string;
  fullAddress: string;
  area: string;
  lat: number;
  lng: number;
}

interface SmartAddressInputProps {
  value: string;
  onChange: (value: string) => void;
  onSelect: (suggestion: AddressSuggestion) => void;
  biasLat?: number;
  biasLng?: number;
  biasCity?: string;
  biasCountry?: string;
  biasCountryCode?: string;
  placeholder?: string;
  required?: boolean;
  verified?: boolean;
  externalSearchQuery?: string;
}

export default function SmartAddressInput({
  value,
  onChange,
  onSelect,
  biasLat,
  biasLng,
  biasCity,
  biasCountry,
  biasCountryCode,
  placeholder = 'Start typing hotel, resort, or street address...',
  required = false,
  verified = false,
  externalSearchQuery,
}: SmartAddressInputProps) {
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const skipNextFetchRef = useRef(false);

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
        setFocused(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Debounced live address lookup as user types
  useEffect(() => {
    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false;
      return;
    }

    const query = value.trim();
    if (!focused || query.length < 3) {
      if (query.length < 3) {
        setSuggestions([]);
        setOpen(false);
      }
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const params = new URLSearchParams({
          mode: 'address',
          q: query,
        });
        if (typeof biasLat === 'number' && !isNaN(biasLat)) params.set('lat', String(biasLat));
        if (typeof biasLng === 'number' && !isNaN(biasLng)) params.set('lng', String(biasLng));
        if (biasCity) params.set('city', biasCity);
        if (biasCountry) params.set('country', biasCountry);
        if (biasCountryCode) params.set('countryCode', biasCountryCode);

        const res = await fetch(`/api/geocode?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as { results?: AddressSuggestion[] };
        const list = Array.isArray(data.results) ? data.results : [];
        setSuggestions(list);
        setOpen(list.length > 0);
      } catch {
        // aborted or network error
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [value, focused, biasLat, biasLng, biasCity, biasCountry, biasCountryCode]);

  // Allow parent to trigger a lookup from the Stay Name if address is blank
  const triggerSearchFromHint = async () => {
    const hint = (externalSearchQuery || value).trim();
    if (hint.length < 2) return;
    setFocused(true);
    setSearching(true);
    try {
      const params = new URLSearchParams({ mode: 'address', q: hint });
      if (typeof biasLat === 'number' && !isNaN(biasLat)) params.set('lat', String(biasLat));
      if (typeof biasLng === 'number' && !isNaN(biasLng)) params.set('lng', String(biasLng));
      if (biasCity) params.set('city', biasCity);
      if (biasCountry) params.set('country', biasCountry);
      if (biasCountryCode) params.set('countryCode', biasCountryCode);

      const res = await fetch(`/api/geocode?${params.toString()}`);
      if (!res.ok) return;
      const data = (await res.json()) as { results?: AddressSuggestion[] };
      const list = Array.isArray(data.results) ? data.results : [];
      setSuggestions(list);
      setOpen(list.length > 0);
    } catch {
      // ignore
    } finally {
      setSearching(false);
    }
  };

  const handlePick = (item: AddressSuggestion) => {
    skipNextFetchRef.current = true;
    onChange(item.fullAddress);
    onSelect(item);
    setSuggestions([]);
    setOpen(false);
  };

  return (
    <div ref={wrapperRef} style={{ position: 'relative' }}>
      <div style={{ position: 'relative' }}>
        <input
          className="pt-input"
          value={value}
          onFocus={() => {
            setFocused(true);
            if (suggestions.length > 0) setOpen(true);
          }}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setOpen(false);
          }}
          placeholder={placeholder}
          required={required}
          autoComplete="off"
          style={{ paddingRight: 36 }}
        />
        <span
          style={{
            position: 'absolute',
            right: 11,
            top: '50%',
            transform: 'translateY(-50%)',
            display: 'inline-flex',
            alignItems: 'center',
            color: verified ? 'var(--accent-lime)' : 'var(--text-muted)',
            pointerEvents: 'none',
          }}
        >
          {searching ? (
            <Loader2 size={15} className="pt-spin" />
          ) : verified ? (
            <CheckCircle2 size={15} strokeWidth={2.8} />
          ) : (
            <MapPin size={14} />
          )}
        </span>
      </div>

      {/* Quick one-tap lookup from stay name when address is still empty */}
      {!value.trim() && externalSearchQuery && externalSearchQuery.trim().length >= 3 && (
        <button
          type="button"
          onClick={triggerSearchFromHint}
          style={{
            marginTop: 6,
            border: 'none',
            background: 'none',
            padding: 0,
            fontSize: 11.5,
            fontWeight: 700,
            color: 'var(--accent-blue)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
          }}
        >
          <MapPin size={12} /> Find full address for &ldquo;{externalSearchQuery.trim()}&rdquo;
        </button>
      )}

      {verified && !open && (
        <div
          style={{
            marginTop: 5,
            fontSize: 11,
            fontWeight: 600,
            color: 'var(--text-muted)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          <CheckCircle2 size={12} color="var(--accent-lime)" strokeWidth={2.8} />
          Verified address &amp; pinned on map
        </div>
      )}

      {/* Live Address Suggestions Dropdown */}
      {open && suggestions.length > 0 && (
        <div
          role="listbox"
          aria-label="Address suggestions"
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            left: 0,
            right: 0,
            zIndex: 60,
            background: 'var(--bg-elevated)',
            border: 'var(--border-width) solid var(--border-color)',
            borderRadius: 'var(--radius-btn)',
            boxShadow: '0 12px 28px rgba(0, 0, 0, 0.18)',
            overflow: 'hidden',
            maxHeight: 240,
            overflowY: 'auto',
          }}
        >
          {suggestions.map((item, idx) => (
            <button
              key={`${item.lat}-${item.lng}-${idx}`}
              type="button"
              role="option"
              aria-selected={false}
              onClick={() => handlePick(item)}
              style={{
                width: '100%',
                border: 'none',
                borderTop: idx > 0 ? '1px solid var(--border-subtle)' : 'none',
                background: 'transparent',
                padding: '10px 12px',
                textAlign: 'left',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 9,
                color: 'var(--text-primary)',
              }}
            >
              <MapPin
                size={14}
                style={{ marginTop: 2, flexShrink: 0, color: 'var(--accent-blue)' }}
              />
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 12.5,
                    fontWeight: 800,
                    lineHeight: 1.3,
                  }}
                >
                  {item.name}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 500,
                    color: 'var(--text-muted)',
                    lineHeight: 1.35,
                    marginTop: 2,
                  }}
                >
                  {item.fullAddress}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
