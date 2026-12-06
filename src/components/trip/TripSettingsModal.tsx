'use client';

import React, { useEffect, useState } from 'react';
import { Check, Copy, Lock, Palette, QrCode, Share2, SlidersHorizontal, X } from 'lucide-react';
import QRCode from 'qrcode';
import { EnabledModules, PublicTrip, ThemePreset } from '@/lib/types';

interface TripSettingsModalProps {
  trip: PublicTrip;
  justCreated?: boolean;
  onUpdateTrip: (patch: Partial<PublicTrip> & { newPasscode?: string }) => Promise<void>;
  onClose: () => void;
}

const THEMES: { id: ThemePreset; label: string; desc: string; swatch: string }[] = [
  { id: 'neobrutalist', label: 'Bold', desc: 'Crisp borders & accents', swatch: '#A3E635' },
  { id: 'glass', label: 'Clean Glass', desc: 'Frosted slate & cobalt', swatch: '#2563EB' },
  { id: 'postcard', label: 'Postcard', desc: 'Warm editorial paper', swatch: '#C2410C' },
  { id: 'midnight', label: 'Midnight', desc: 'High-contrast dark', swatch: '#FBBF24' },
];

export default function TripSettingsModal({
  trip,
  justCreated = false,
  onUpdateTrip,
  onClose,
}: TripSettingsModalProps) {
  const [section, setSection] = useState<'share' | 'customize'>('share');
  const [qrUrl, setQrUrl] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [newPasscode, setNewPasscode] = useState('');
  const [savingPin, setSavingPin] = useState(false);
  const [pinSaved, setPinSaved] = useState(false);

  const shareUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/t/${trip.slug}` : `/t/${trip.slug}`;

  useEffect(() => {
    QRCode.toDataURL(shareUrl, { width: 220, margin: 1 })
      .then(setQrUrl)
      .catch(() => {});
  }, [shareUrl]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore
    }
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(trip.shortCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // ignore
    }
  };

  const nativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `${trip.title} — RoamKit`,
          text: `Open our ${trip.destination.city} trip guide (Code: ${trip.shortCode})`,
          url: shareUrl,
        });
      } catch {
        // user cancelled
      }
    } else {
      copyLink();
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
      setPinSaved(true);
      setTimeout(() => setPinSaved(false), 2200);
    } finally {
      setSavingPin(false);
    }
  };

  return (
    <div className="pt-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="pt-modal" onClick={(e) => e.stopPropagation()}>
        <div
          className="pt-modal-header"
          style={{ background: 'var(--accent-lime)', color: 'var(--text-on-accent)' }}
        >
          <div>
            <div style={{ fontSize: 10, fontWeight: 900, letterSpacing: '0.1em', opacity: 0.72, textTransform: 'uppercase' }}>
              {justCreated ? 'PRIVATE & UNLISTED' : trip.title}
            </div>
            <h3 className="pt-heading" style={{ fontSize: 18, color: 'inherit', marginTop: 2 }}>
              {justCreated ? 'Your Trip Is Ready' : 'Share & Settings'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pt-btn pt-btn-icon"
            style={{ background: '#ffffff', color: '#111111' }}
            aria-label="Close settings"
          >
            <X size={18} strokeWidth={3} />
          </button>
        </div>

        <div className="pt-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Clean 2-tab switcher */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button
              type="button"
              onClick={() => setSection('share')}
              className={`pt-btn ${section === 'share' ? 'pt-btn-blue' : ''}`}
              style={{ fontSize: 11, padding: '9px 10px' }}
            >
              <Share2 size={13} strokeWidth={2.6} /> Share &amp; Privacy
            </button>
            <button
              type="button"
              onClick={() => setSection('customize')}
              className={`pt-btn ${section === 'customize' ? 'pt-btn-yellow' : ''}`}
              style={{ fontSize: 11, padding: '9px 10px' }}
            >
              <SlidersHorizontal size={13} strokeWidth={2.6} /> Theme &amp; Tabs
            </button>
          </div>

          {section === 'share' ? (
            <>
              <p style={{ margin: 0, fontSize: 12.5, fontWeight: 500, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                This trip is unlisted and never shown publicly. Share it using the code, direct link, or QR code below.
              </p>

              {/* Trip Code */}
              <div
                style={{
                  padding: 14,
                  borderRadius: 'var(--radius-card)',
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--bg-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                    Trip Code
                  </div>
                  <div
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: 26,
                      fontWeight: 900,
                      letterSpacing: '0.18em',
                      marginTop: 2,
                    }}
                  >
                    {trip.shortCode}
                  </div>
                </div>
                <button type="button" onClick={copyCode} className="pt-btn pt-btn-yellow" style={{ fontSize: 11 }}>
                  {copiedCode ? <Check size={14} /> : <Copy size={14} />}
                  {copiedCode ? 'Copied' : 'Copy Code'}
                </button>
              </div>

              {/* QR Code + Share Link */}
              <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                {qrUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qrUrl}
                    alt={`QR code for ${trip.title}`}
                    style={{
                      width: 108,
                      height: 108,
                      borderRadius: 12,
                      border: '1.5px solid var(--border-color)',
                      background: '#ffffff',
                      padding: 6,
                      flexShrink: 0,
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: 108,
                      height: 108,
                      borderRadius: 12,
                      border: '1.5px solid var(--border-color)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <QrCode size={26} />
                  </div>
                )}

                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    Direct Link
                  </div>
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
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button type="button" onClick={copyLink} className="pt-btn pt-btn-blue" style={{ flex: 1, fontSize: 11, padding: '8px 10px' }}>
                      {copiedLink ? <Check size={13} /> : <Copy size={13} />}
                      {copiedLink ? 'Copied!' : 'Copy Link'}
                    </button>
                    <button type="button" onClick={nativeShare} className="pt-btn pt-btn-lime" style={{ fontSize: 11, padding: '8px 10px' }} title="Share via device">
                      <Share2 size={13} /> Share
                    </button>
                  </div>
                </div>
              </div>

              {/* Optional Passcode */}
              <form
                onSubmit={handleSavePasscode}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  paddingTop: 14,
                  borderTop: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    <Lock size={13} /> Passcode
                  </span>
                  <span
                    className="pt-pill"
                    style={{
                      background: trip.hasPasscode ? 'var(--accent-lime)' : 'var(--bg-subtle)',
                      color: trip.hasPasscode ? 'var(--text-on-accent)' : 'var(--text-muted)',
                    }}
                  >
                    {trip.hasPasscode ? 'Protected' : 'Open to link holders'}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    className="pt-input"
                    value={newPasscode}
                    onChange={(e) => setNewPasscode(e.target.value)}
                    placeholder={trip.hasPasscode ? 'New passcode (blank removes lock)' : 'Add optional passcode...'}
                    style={{ padding: '9px 12px', fontSize: 13 }}
                  />
                  <button type="submit" disabled={savingPin} className="pt-btn pt-btn-dark" style={{ fontSize: 11 }}>
                    {savingPin ? '...' : pinSaved ? 'Saved!' : 'Save'}
                  </button>
                </div>
              </form>
            </>
          ) : (
            <>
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
                        className="pt-card interactive"
                        style={{
                          padding: 12,
                          textAlign: 'left',
                          borderWidth: active ? 2.5 : undefined,
                          borderColor: active ? t.swatch : undefined,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                          <span
                            style={{
                              width: 11,
                              height: 11,
                              borderRadius: 999,
                              background: t.swatch,
                              border: '1px solid rgba(0,0,0,0.25)',
                              flexShrink: 0,
                            }}
                          />
                          <span style={{ fontSize: 12.5, fontWeight: 800 }}>{t.label}</span>
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 500 }}>{t.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Active Modules */}
              <section style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
                <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Visible Tabs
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
            </>
          )}
        </div>

        <div className="pt-modal-footer">
          <button type="button" onClick={onClose} className="pt-btn pt-btn-primary" style={{ width: '100%' }}>
            {justCreated ? 'Open My Trip →' : 'Done'}
          </button>
        </div>
      </div>
    </div>
  );
}
