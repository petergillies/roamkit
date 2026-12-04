'use client';

import React, { useState } from 'react';
import { Pin, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { InfoCard, PublicTrip } from '@/lib/types';

interface CardsTabProps {
  trip: PublicTrip;
  onOpenCard: (card: InfoCard) => void;
  onSaveCards: (cards: InfoCard[]) => Promise<void>;
}

export default function CardsTab({ trip, onOpenCard, onSaveCards }: CardsTabProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [mode, setMode] = useState<'allergy' | 'taxi' | 'custom'>('allergy');
  const [title, setTitle] = useState('');
  const [detail, setDetail] = useState('');
  const [localText, setLocalText] = useState('');
  const [generating, setGenerating] = useState(false);

  const handleTogglePin = async (id: string) => {
    await onSaveCards(
      trip.infoCards.map((c) => (c.id === id ? { ...c, pinnedToHome: !c.pinnedToHome } : c))
    );
  };

  const handleDelete = async (id: string) => {
    await onSaveCards(trip.infoCards.filter((c) => c.id !== id));
  };

  const handleCreateCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (generating) return;

    if (mode === 'custom') {
      if (!title.trim() || !localText.trim()) return;
      const customCard: InfoCard = {
        id: `card-${Date.now().toString(36)}`,
        type: 'custom',
        title: title.trim(),
        subtitle: 'Custom Card',
        icon: '🪪',
        accent: 'yellow',
        pinnedToHome: true,
        localLanguageLabel: trip.destination.localLanguageName.toUpperCase(),
        localBody: localText.trim(),
        englishBody: detail.trim() || undefined,
      };
      await onSaveCards([...trip.infoCards, customCard]);
      setTitle('');
      setDetail('');
      setLocalText('');
      setShowAdd(false);
      return;
    }

    setGenerating(true);
    try {
      const res = await fetch('/api/ai/card', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: trip.slug,
          type: mode,
          label: title.trim() || (mode === 'taxi' ? 'Destination' : 'Food Allergy'),
          detail: detail.trim() || title.trim(),
        }),
      });
      const data = await res.json();
      if (data.card) {
        const next = [...trip.infoCards, data.card];
        await onSaveCards(next);
        onOpenCard(data.card);
      }
      setTitle('');
      setDetail('');
      setShowAdd(false);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div>
          <h2 className="pt-heading" style={{ fontSize: 20 }}>
            Show-to-Local Cards
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>
            Tap any card for full-screen high-contrast display. Cached offline.
          </p>
        </div>
        <button type="button" onClick={() => setShowAdd(true)} className="pt-btn pt-btn-lime">
          <Plus size={15} strokeWidth={3} /> New Card
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {trip.infoCards.map((card) => (
          <div
            key={card.id}
            className="pt-card interactive"
            onClick={() => onOpenCard(card)}
            style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
              <div
                className={`accent-${card.accent === 'red' ? 'pink' : card.accent}`}
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  border: '2px solid #111111',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 22,
                  flexShrink: 0,
                  background:
                    card.accent === 'pink'
                      ? 'var(--accent-pink)'
                      : card.accent === 'blue'
                      ? 'var(--accent-blue)'
                      : card.accent === 'yellow'
                      ? 'var(--accent-yellow)'
                      : 'var(--accent-lime)',
                }}
              >
                {card.icon}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 15, fontWeight: 900 }}>{card.title}</div>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 200 }}>
                  {card.subtitle || card.localBody}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 6 }} onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => handleTogglePin(card.id)}
                className={`pt-btn pt-btn-icon ${card.pinnedToHome ? 'pt-btn-yellow' : ''}`}
                style={{ width: 34, height: 34 }}
                title={card.pinnedToHome ? 'Pinned to Home' : 'Pin to Home'}
              >
                <Pin size={14} strokeWidth={2.8} />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(card.id)}
                className="pt-btn pt-btn-icon"
                style={{ width: 34, height: 34, color: 'var(--text-muted)' }}
                title="Delete card"
              >
                <Trash2 size={14} strokeWidth={2.5} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {showAdd && (
        <div className="pt-modal-backdrop" onClick={() => setShowAdd(false)} role="dialog" aria-modal="true">
          <form className="pt-modal" onClick={(e) => e.stopPropagation()} onSubmit={handleCreateCard}>
            <div className="pt-modal-header" style={{ background: 'var(--accent-pink)', color: 'var(--text-on-accent)' }}>
              <h3 className="pt-heading" style={{ fontSize: 18, color: 'inherit' }}>
                Create Bilingual Card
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
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                {(['allergy', 'taxi', 'custom'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setMode(t)}
                    className={`pt-btn ${mode === t ? 'pt-btn-yellow' : ''}`}
                    style={{ fontSize: 11, padding: '9px 6px' }}
                  >
                    {t === 'allergy' ? '⚠️ Allergy' : t === 'taxi' ? '🚕 Taxi' : '🪪 Custom'}
                  </button>
                ))}
              </div>

              {mode === 'allergy' && (
                <div>
                  <label className="pt-label">Allergen or Dietary Restriction *</label>
                  <input
                    className="pt-input"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Shellfish, Peanuts, Coeliac / Gluten-Free"
                    required
                  />
                  <p style={{ margin: '6px 0 0', fontSize: 11, color: 'var(--text-muted)' }}>
                    Auto-generates a chef card in {trip.destination.localLanguageName} with regional hidden-ingredient alerts.
                  </p>
                </div>
              )}

              {mode === 'taxi' && (
                <>
                  <div>
                    <label className="pt-label">Place Name</label>
                    <input
                      className="pt-input"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Airport Bus Stop, Airbnb, Hotel"
                    />
                  </div>
                  <div>
                    <label className="pt-label">Full Address *</label>
                    <textarea
                      className="pt-textarea"
                      rows={2}
                      value={detail}
                      onChange={(e) => setDetail(e.target.value)}
                      placeholder="Paste street address or landmark..."
                      required
                    />
                  </div>
                </>
              )}

              {mode === 'custom' && (
                <>
                  <div>
                    <label className="pt-label">Card Title *</label>
                    <input
                      className="pt-input"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Door Code & Wi-Fi, No Ice Please"
                      required
                    />
                  </div>
                  <div>
                    <label className="pt-label">Main Display Text *</label>
                    <textarea
                      className="pt-textarea"
                      rows={3}
                      value={localText}
                      onChange={(e) => setLocalText(e.target.value)}
                      placeholder="Big text shown on the card..."
                      required
                    />
                  </div>
                  <div>
                    <label className="pt-label">English Reference / Notes (Optional)</label>
                    <input
                      className="pt-input"
                      value={detail}
                      onChange={(e) => setDetail(e.target.value)}
                      placeholder="Optional note for yourself..."
                    />
                  </div>
                </>
              )}
            </div>

            <div className="pt-modal-footer">
              <button type="submit" disabled={generating} className="pt-btn pt-btn-primary" style={{ width: '100%' }}>
                <Sparkles size={15} /> {generating ? 'Generating Card...' : 'Add to Card Vault'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
