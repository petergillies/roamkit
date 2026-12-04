'use client';

import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { TravelerBalance } from '@/lib/finance';

interface WhoPaysMiniGameProps {
  attendees: TravelerBalance[];
  onClose: () => void;
}

const SLICE_COLORS = [
  '#38BDF8',
  '#F472B6',
  '#FDE047',
  '#FFFFFF',
  '#A3E635',
  '#FB923C',
  '#2DD4BF',
  '#FCA5A5',
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function slicePath(startAngle: number, endAngle: number) {
  const span = Math.min(endAngle - startAngle, 359.99);
  const start = polarToCartesian(150, 150, 146, startAngle);
  const end = polarToCartesian(150, 150, 146, startAngle + span);
  const largeArc = span <= 180 ? '0' : '1';
  return `M 150 150 L ${start.x} ${start.y} A 146 146 0 ${largeArc} 1 ${end.x} ${end.y} Z`;
}

export default function WhoPaysMiniGame({ attendees, onClose }: WhoPaysMiniGameProps) {
  const [phase, setPhase] = useState<'ready' | 'spinning' | 'result'>('ready');
  const [rotation, setRotation] = useState(0);
  const [selectedPayer, setSelectedPayer] = useState<string>('');

  // Weighted by current net balance: people who owe the most get larger slices, with a minimum 5% floor for everyone
  const wheelData = useMemo(() => {
    if (attendees.length === 0) return [];
    const maxNet = Math.max(...attendees.map((a) => a.net));
    const shifted = attendees.map((a) => ({
      ...a,
      deficit: Math.max(0, maxNet - a.net),
    }));
    const totalDeficit = shifted.reduce((sum, a) => sum + a.deficit, 0);
    const n = attendees.length;
    const minPct = Math.min(0.05, 0.5 / n);
    let baseline = 10;
    if (totalDeficit > 0 && 1 - minPct * n > 0) {
      baseline = (minPct * totalDeficit) / (1 - minPct * n);
    }

    const weighted = shifted.map((a) => ({ ...a, weight: a.deficit + baseline }));
    const totalWeight = weighted.reduce((sum, a) => sum + a.weight, 0);

    let cursor = 0;
    return weighted.map((a, idx) => {
      const pct = a.weight / totalWeight;
      const angle = pct * 360;
      const startAngle = cursor;
      cursor += angle;
      return {
        ...a,
        pct,
        startAngle,
        endAngle: cursor,
        color: SLICE_COLORS[idx % SLICE_COLORS.length],
      };
    });
  }, [attendees]);

  const handleSpin = () => {
    if (wheelData.length === 0 || phase === 'spinning') return;
    setPhase('spinning');

    const roll = Math.random();
    let acc = 0;
    let chosen = wheelData[0];
    for (const slice of wheelData) {
      acc += slice.pct;
      if (roll <= acc) {
        chosen = slice;
        break;
      }
    }

    setSelectedPayer(chosen.name);

    const mid = chosen.startAngle + (chosen.endAngle - chosen.startAngle) / 2;
    const jitter = (Math.random() - 0.5) * (chosen.endAngle - chosen.startAngle) * 0.7;
    const landingAngle = mid + jitter;
    const base = Math.floor(rotation / 360) * 360;
    const spins = 5 + Math.floor(Math.random() * 3);
    const nextRotation = base + spins * 360 + (360 - landingAngle);
    setRotation(nextRotation);

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([40, 80, 40, 80, 40, 120, 80]);
    }

    window.setTimeout(() => {
      setPhase('result');
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([180, 80, 180]);
      }
    }, 3400);
  };

  return (
    <div className="pt-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      {phase !== 'result' ? (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            background: '#A3E635',
            color: '#111111',
            border: '4px solid #111111',
            borderRadius: 20,
            padding: 22,
            width: '100%',
            maxWidth: 360,
            boxShadow: '8px 8px 0px #111111',
            position: 'relative',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wheel"
            style={{
              position: 'absolute',
              top: -14,
              right: -14,
              width: 38,
              height: 38,
              borderRadius: 999,
              background: '#F472B6',
              border: '3px solid #111111',
              color: '#111111',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '3px 3px 0px #111111',
            }}
          >
            <X size={18} strokeWidth={3} />
          </button>

          <h2
            style={{
              margin: '0 0 4px',
              textAlign: 'center',
              fontFamily: 'var(--font-mono)',
              fontSize: 30,
              fontWeight: 900,
              letterSpacing: '-0.04em',
            }}
          >
            WHO PAYS?
          </h2>
          <p style={{ margin: '0 0 18px', textAlign: 'center', fontSize: 11, fontWeight: 800, opacity: 0.72, textTransform: 'uppercase' }}>
            Odds weighted by live group balances
          </p>

          <div style={{ position: 'relative', width: 276, height: 276, margin: '0 auto 20px' }}>
            {/* Top Pointer */}
            <div
              style={{
                position: 'absolute',
                top: -12,
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 10,
                width: 0,
                height: 0,
                borderLeft: '14px solid transparent',
                borderRight: '14px solid transparent',
                borderTop: '24px solid #111111',
              }}
            />

            <div
              style={{
                width: '100%',
                height: '100%',
                borderRadius: '50%',
                border: '4px solid #111111',
                overflow: 'hidden',
                background: '#111111',
                transform: `rotate(${rotation}deg)`,
                transition:
                  phase === 'spinning'
                    ? 'transform 3.2s cubic-bezier(0.15, 0.85, 0.15, 1)'
                    : 'none',
              }}
            >
              <svg viewBox="0 0 300 300" style={{ width: '100%', height: '100%', display: 'block' }}>
                {wheelData.map((s, idx) => {
                  const mid = s.startAngle + (s.endAngle - s.startAngle) / 2;
                  const pos = polarToCartesian(150, 150, 96, mid);
                  return (
                    <g key={s.name + idx}>
                      <path d={slicePath(s.startAngle, s.endAngle)} fill={s.color} stroke="#111111" strokeWidth="3.5" />
                      {s.pct >= 0.05 && (
                        <text
                          x={pos.x}
                          y={pos.y}
                          fill="#111111"
                          fontSize="14"
                          fontWeight="900"
                          fontFamily="monospace"
                          textAnchor="middle"
                          dominantBaseline="middle"
                          transform={`rotate(${mid - 90}, ${pos.x}, ${pos.y})`}
                        >
                          {s.name.slice(0, 10)} ({Math.round(s.pct * 100)}%)
                        </text>
                      )}
                    </g>
                  );
                })}
                <circle cx="150" cy="150" r="18" fill="#111111" />
                <circle cx="150" cy="150" r="9" fill="#ffffff" />
              </svg>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSpin}
            disabled={phase === 'spinning'}
            style={{
              width: '100%',
              padding: '15px 18px',
              background: '#ffffff',
              color: '#111111',
              border: '3px solid #111111',
              borderRadius: 12,
              fontFamily: 'var(--font-mono)',
              fontSize: 20,
              fontWeight: 900,
              letterSpacing: '0.1em',
              boxShadow: '4px 4px 0px #111111',
            }}
          >
            {phase === 'spinning' ? 'SPINNING...' : 'SPIN THE WHEEL'}
          </button>
        </div>
      ) : (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            background: '#EF4444',
            color: '#ffffff',
            border: '4px solid #111111',
            borderRadius: 24,
            padding: '32px 24px',
            width: '100%',
            maxWidth: 370,
            boxShadow: '8px 8px 0px #111111',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 900, letterSpacing: '0.18em', marginBottom: 8, opacity: 0.9 }}>
            THE WHEEL HAS SPOKEN
          </div>
          <h2
            style={{
              margin: '0 0 22px',
              fontFamily: 'var(--font-mono)',
              fontSize: 44,
              fontWeight: 900,
              lineHeight: 1.05,
              textShadow: '4px 4px 0px #111111',
            }}
          >
            {selectedPayer.toUpperCase()} PAYS!
          </h2>

          <div style={{ fontSize: 58, marginBottom: 24 }} aria-hidden="true">
            💸😅🎉
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              onClick={() => setPhase('ready')}
              style={{
                flex: 1,
                padding: '14px 12px',
                background: '#ffffff',
                color: '#111111',
                border: '3px solid #111111',
                borderRadius: 12,
                fontFamily: 'var(--font-mono)',
                fontSize: 14,
                fontWeight: 900,
                boxShadow: '4px 4px 0px #111111',
              }}
            >
              SPIN AGAIN
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{
                flex: 1.4,
                padding: '14px 12px',
                background: '#FDE047',
                color: '#111111',
                border: '3px solid #111111',
                borderRadius: 12,
                fontFamily: 'var(--font-mono)',
                fontSize: 14,
                fontWeight: 900,
                boxShadow: '4px 4px 0px #111111',
              }}
            >
              ACCEPT FATE
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
