'use client';

import React, { useEffect, useState } from 'react';
import { Check, Copy, Lock, QrCode, Share2, X } from 'lucide-react';
import QRCode from 'qrcode';
import { PublicTrip } from '@/lib/types';

interface ShareTripModalProps {
  trip: PublicTrip;
  justCreated?: boolean;
  onUpdatePasscode: (newPasscode: string) => Promise<void>;
  onClose: () => void;
}

export default function ShareTripModal({
  trip,
  justCreated = false,
  onUpdatePasscode,
  onClose,
}: ShareTripModalProps) {
  const [qrUrl, setQrUrl] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [savingPin, setSavingPin] = useState(false);
  const [pinSaved, setPinSaved] = useState(false);

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/t/${trip.slug}`
      : `/t/${trip.slug}`;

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
          text: `Open our ${trip.destination.city} trip kit (Code: ${trip.shortCode})`,
          url: shareUrl,
        });
      } catch {
        // user cancelled
      }
    } else {
      copyLink();
    }
  };

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPin(true);
    try {
      await onUpdatePasscode(passcodeInput);
      setPasscodeInput('');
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
              {justCreated ? 'PRIVATE LINK • NOT LISTED PUBLICLY' : 'SHARE WITH YOUR CREW'}
            </div>
            <h3 className="pt-heading" style={{ fontSize: 19, color: 'inherit', marginTop: 2 }}>
              {justCreated ? '🎉 Your Trip Kit Is Ready!' : `Share ${trip.title}`}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pt-btn pt-btn-icon"
            style={{ background: '#ffffff', color: '#111111' }}
            aria-label="Close share dialog"
          >
            <X size={18} strokeWidth={3} />
          </button>
        </div>

        <div className="pt-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <p style={{ margin: 0, fontSize: 12.5, fontWeight: 600, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            Your trip is <strong>unlisted</strong> and never shown on the public homepage. Share the <strong>6-character code</strong>, <strong>link</strong>, or <strong>QR code</strong> below with your group.
          </p>

          {/* Short Code Box */}
          <div
            className="pt-card"
            style={{
              padding: 14,
              background: 'var(--bg-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <div>
              <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                TRIP SHORT CODE
              </div>
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 28,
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
                  width: 112,
                  height: 112,
                  borderRadius: 12,
                  border: '2px solid var(--border-color)',
                  background: '#ffffff',
                  padding: 6,
                  flexShrink: 0,
                }}
              />
            ) : (
              <div
                style={{
                  width: 112,
                  height: 112,
                  borderRadius: 12,
                  border: '2px solid var(--border-color)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <QrCode size={28} />
              </div>
            )}

            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                DIRECT SHARE LINK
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

          {/* Optional Group Passcode */}
          <form onSubmit={handleSavePin} style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 12, borderTop: '1.5px solid var(--border-subtle)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                <Lock size={13} /> Group Passcode
              </span>
              <span className="pt-pill" style={{ background: trip.hasPasscode ? 'var(--accent-lime)' : 'var(--bg-subtle)', color: trip.hasPasscode ? '#111111' : 'var(--text-muted)' }}>
                {trip.hasPasscode ? '🔒 Protected' : 'Open to link holders'}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="pt-input"
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder={trip.hasPasscode ? 'New passcode (blank removes lock)' : 'Add optional passcode...'}
                style={{ padding: '9px 12px', fontSize: 13 }}
              />
              <button type="submit" disabled={savingPin} className="pt-btn pt-btn-dark" style={{ fontSize: 11 }}>
                {savingPin ? '...' : pinSaved ? 'Saved!' : 'Set'}
              </button>
            </div>
          </form>
        </div>

        <div className="pt-modal-footer">
          <button type="button" onClick={onClose} className="pt-btn pt-btn-primary" style={{ width: '100%' }}>
            {justCreated ? 'Open My Trip Kit →' : 'Done'}
          </button>
        </div>
      </div>
    </div>
  );
}
