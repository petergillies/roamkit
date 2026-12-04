'use client';

import React, { useState } from 'react';
import { Volume2, X, ZoomIn, ZoomOut } from 'lucide-react';
import { InfoCard } from '@/lib/types';

interface SafetyCardModalProps {
  card: InfoCard;
  localLanguageCode: string;
  onClose: () => void;
}

export default function SafetyCardModal({
  card,
  localLanguageCode,
  onClose,
}: SafetyCardModalProps) {
  const [largeText, setLargeText] = useState(card.type === 'taxi');

  const accentVar =
    card.accent === 'pink'
      ? 'var(--accent-pink)'
      : card.accent === 'blue'
      ? 'var(--accent-blue)'
      : card.accent === 'yellow'
      ? 'var(--accent-yellow)'
      : card.accent === 'red'
      ? 'var(--accent-red)'
      : 'var(--accent-lime)';

  const speakLocal = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const text = [card.localHeadline, card.localBody].filter(Boolean).join('. ');
    const utt = new SpeechSynthesisUtterance(text);
    utt.lang = localLanguageCode || 'en-US';
    utt.rate = 0.85;
    window.speechSynthesis.speak(utt);
  };

  return (
    <div className="pt-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="pt-modal" onClick={(e) => e.stopPropagation()}>
        <div
          className="pt-modal-header"
          style={{ background: accentVar, color: 'var(--text-on-accent)' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 999,
                background: '#ffffff',
                border: '2px solid #111111',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 22,
                flexShrink: 0,
              }}
            >
              {card.icon}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.12em', opacity: 0.72, textTransform: 'uppercase' }}>
                {card.subtitle || 'SHOW-TO-LOCAL CARD'}
              </div>
              <h2 className="pt-heading" style={{ fontSize: 19, color: 'inherit' }}>
                {card.title}
              </h2>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              onClick={() => setLargeText((v) => !v)}
              className="pt-btn pt-btn-icon"
              style={{ background: '#ffffff', color: '#111111', borderColor: '#111111' }}
              title={largeText ? 'Normal text size' : 'Boost text size for showing locals'}
            >
              {largeText ? <ZoomOut size={16} strokeWidth={2.8} /> : <ZoomIn size={16} strokeWidth={2.8} />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="pt-btn pt-btn-icon"
              style={{ background: '#ffffff', color: '#111111', borderColor: '#111111' }}
              aria-label="Close card"
            >
              <X size={18} strokeWidth={3} />
            </button>
          </div>
        </div>

        <div className="pt-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Primary Local-Language Section */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 800,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  background: '#111111',
                  color: '#ffffff',
                  padding: '4px 10px',
                  borderRadius: 8,
                }}
              >
                {card.localLanguageLabel || 'LOCAL SCRIPT'}
              </span>

              <button
                type="button"
                onClick={speakLocal}
                className="pt-btn"
                style={{ padding: '6px 10px', fontSize: 10 }}
              >
                <Volume2 size={14} strokeWidth={2.8} />
                Speak
              </button>
            </div>

            {card.localHeadline && (
              <p
                style={{
                  margin: 0,
                  fontSize: largeText ? 22 : 17,
                  fontWeight: 900,
                  lineHeight: 1.25,
                  color: card.type === 'allergy' || card.type === 'dietary' ? '#dc2626' : 'var(--text-primary)',
                }}
              >
                {card.localHeadline}
              </p>
            )}

            <p
              style={{
                margin: 0,
                fontSize: largeText ? 26 : 15,
                fontWeight: largeText ? 900 : 700,
                lineHeight: largeText ? 1.25 : 1.55,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {card.localBody}
            </p>

            {card.localBullets && card.localBullets.length > 0 && (
              <div
                style={{
                  background: 'var(--bg-subtle)',
                  border: '1.5px solid var(--border-subtle)',
                  borderRadius: 12,
                  padding: 12,
                }}
              >
                <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 700, lineHeight: 1.45 }}>
                  {card.localBullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
            )}

            {card.localChecklist && card.localChecklist.length > 0 && (
              <div
                style={{
                  background: 'var(--bg-subtle)',
                  border: '1.5px solid var(--border-subtle)',
                  borderRadius: 12,
                  padding: 12,
                }}
              >
                {card.localChecklistTitle && (
                  <div style={{ fontSize: 11, fontWeight: 900, textTransform: 'uppercase', marginBottom: 6 }}>
                    {card.localChecklistTitle}
                  </div>
                )}
                <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 700, lineHeight: 1.45 }}>
                  {card.localChecklist.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* English Reference Section */}
          {(card.englishHeadline || card.englishBody) && (
            <div
              style={{
                borderTop: '2px dashed var(--border-subtle)',
                paddingTop: 16,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <span className="pt-pill" style={{ width: 'fit-content' }}>
                {card.englishHeadline || 'ENGLISH REFERENCE'}
              </span>
              {card.englishBody && (
                <p style={{ margin: 0, fontSize: 13, fontWeight: 600, lineHeight: 1.55, color: 'var(--text-secondary)' }}>
                  {card.englishBody}
                </p>
              )}
              {card.englishBullets && card.englishBullets.length > 0 && (
                <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  {card.englishBullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              )}
              {card.englishChecklist && card.englishChecklist.length > 0 && (
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {card.englishChecklistTitle && (
                    <div style={{ fontWeight: 800, marginBottom: 4 }}>{card.englishChecklistTitle}</div>
                  )}
                  <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {card.englishChecklist.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {card.disclaimer && (
            <p
              style={{
                margin: 0,
                fontSize: 11,
                lineHeight: 1.45,
                color: 'var(--text-muted)',
                background: 'var(--bg-subtle)',
                padding: '10px 12px',
                borderRadius: 10,
              }}
            >
              {card.disclaimer}
            </p>
          )}
        </div>

        <div className="pt-modal-footer">
          <button
            type="button"
            onClick={onClose}
            className="pt-btn"
            style={{
              width: '100%',
              padding: '14px 16px',
              background: accentVar,
              color: 'var(--text-on-accent)',
            }}
          >
            Close Card
          </button>
        </div>
      </div>
    </div>
  );
}
