'use client';

import React, { useEffect, useState } from 'react';
import { Check, Copy, Lock, Palette, QrCode, X } from 'lucide-react';
import QRCode from 'qrcode';
import { EnabledModules, PublicTrip, ThemePreset } from '@/lib/types';

interface TripSettingsModalProps {
  trip: PublicTrip;
  onUpdateTrip: (patch: Partial<PublicTrip> & { newPasscode?: string }) => Promise<void>;
  onClose: () => void;
}

const THEMES: { id: ThemePreset; label: string; desc: string; swatch: string }[] = [
  { id: 'neobrutalist', label: 'Neobrutalist', desc: 'Bold borders & stickers', swatch: '#A3E635' },
  { id: 'glass', label: 'Clean Glass', desc: 'Frosted slate & cobalt', swatch: '#2563EB' },
  { id: 'postcard', label: 'Postcard', desc: 'Warm editorial paper', swatch: '#C2410C' },
  { id: 'midnight', label: 'Midnight', desc: 'High-contrast dark', swatch: '#FBBF24' },
];

export default function TripSettingsModal({
  trip,
  onUpdateTrip,
  onClose,
}: TripSettingsModalProps) {
  const [qrUrl, setQrUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [newPasscode, setNewPasscode] = useState('');
  const [savingPin, setSavingPin] = useState(false);

  const shareUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/t/${trip.slug}` : `/t/${trip.slug}`;

  useEffect(() => {
    QRCode.toDataURL(shareUrl, { width: 180, margin: 1 })
      .then(setQrUrl)
      .catch(() => {});
  }, [shareUrl]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const toggleModule = async (key: keyof EnabledModules) => {
    await onUpdateTrip({
      enabledModules: {
        ...trip.enabledModules,
        [key]: !trip.enabledModules[key],
      },
    });
  };

  const handleSavePasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPin(true);
    try {
      await onUpdateTrip({ newPasscode });
      setNewPasscode('');
    } finally {
      setSavingPin(false);
    }
  };

  return (
    <div className="pt-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="pt-modal" onClick={(e) => e.stopPropagation()}>
        <div className="pt-modal-header" style={{ background: 'var(--accent-yellow)', color: '#111111' }}>
          <h3 className="pt-heading" style={{ fontSize: 18, color: '#111111' }}>
            Share & Customize
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="pt-btn pt-btn-icon"
            style={{ background: '#ffffff', color: '#111111' }}
          >
            <X size={18} strokeWidth={3} />
          </button>
        </div>

        <div className="pt-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Share & QR */}
          <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                <QrCode size={14} /> Share With Crew
              </span>
              <span className="pt-pill" style={{ fontFamily: 'var(--font-mono)', letterSpacing: '0.12em', background: 'var(--accent-yellow)', color: '#111111' }}>
                CODE: {trip.shortCode}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              {qrUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={qrUrl}
                  alt="Trip QR code"
                  style={{
                    width: 88,
                    height: 88,
                    borderRadius: 10,
                    border: '2px solid var(--border-color)',
                    background: '#ffffff',
                    padding: 4,
                  }}
                />
              )}
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    fontFamily: 'var(--font-mono)',
                    background: 'var(--bg-subtle)',
                    padding: '8px 10px',
                    borderRadius: 8,
                    wordBreak: 'break-all',
                  }}
                >
                  {shareUrl}
                </div>
                <button type="button" onClick={copyLink} className="pt-btn pt-btn-lime" style={{ fontSize: 11 }}>
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? 'Copied Link!' : 'Copy Share Link'}
                </button>
              </div>
            </div>
          </section>

          {/* Theme Switcher */}
          <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              <Palette size={14} /> Visual Theme
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {THEMES.map((t) => {
                const active = trip.theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onUpdateTrip({ theme: t.id, defaultMode: t.id === 'midnight' ? 'dark' : 'light' })}
                    className={`pt-card interactive`}
                    style={{
                      padding: 10,
                      textAlign: 'left',
                      borderWidth: active ? 3 : undefined,
                      borderColor: active ? t.swatch : undefined,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                      <span
                        style={{
                          width: 12,
                          height: 12,
                          borderRadius: 999,
                          background: t.swatch,
                          border: '1.5px solid #111',
                        }}
                      />
                      <span style={{ fontSize: 12, fontWeight: 900 }}>{t.label}</span>
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600 }}>{t.desc}</div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Active Modules */}
          <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Active Tabs
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {(
                [
                  ['itinerary', 'Plan'],
                  ['map', 'Map'],
                  ['cards', 'Cards'],
                  ['language', 'Guide'],
                  ['logistics', 'Info'],
                  ['budget', 'Spend'],
                ] as [keyof EnabledModules, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleModule(key)}
                  className={`pt-btn ${trip.enabledModules[key] ? 'pt-btn-blue' : ''}`}
                  style={{ padding: '7px 11px', fontSize: 11 }}
                >
                  {trip.enabledModules[key] ? '✓ ' : '+ '}
                  {label}
                </button>
              ))}
            </div>
          </section>

          {/* Group Passcode */}
          <form onSubmit={handleSavePasscode} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              <Lock size={14} /> Group Passcode ({trip.hasPasscode ? 'Protected' : 'Open Link'})
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="pt-input"
                value={newPasscode}
                onChange={(e) => setNewPasscode(e.target.value)}
                placeholder={trip.hasPasscode ? 'New passcode (blank to remove)' : 'Set optional passcode...'}
                style={{ padding: '9px 12px', fontSize: 13 }}
              />
              <button type="submit" disabled={savingPin} className="pt-btn pt-btn-dark" style={{ fontSize: 11 }}>
                {savingPin ? '...' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
