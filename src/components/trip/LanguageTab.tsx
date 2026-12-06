'use client';

import React, { useState } from 'react';
import { ArrowUp, BookmarkPlus, MessageCircle, Volume2 } from 'lucide-react';
import { ChatMessage, PhraseItem, PublicTrip } from '@/lib/types';

interface LanguageTabProps {
  trip: PublicTrip;
  messages: ChatMessage[];
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  onSavePhrases: (phrases: PhraseItem[]) => Promise<void>;
}

export default function LanguageTab({
  trip,
  messages,
  setMessages,
  onSavePhrases,
}: LanguageTabProps) {
  const [subView, setSubView] = useState<'phrases' | 'chat'>(
    trip.phrases.length > 0 ? 'phrases' : 'chat'
  );
  const [transInput, setTransInput] = useState('');
  const [transResult, setTransResult] = useState<{
    local: string;
    romanization: string;
    pronunciation: string;
  } | null>(null);
  const [translating, setTranslating] = useState(false);

  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  const speak = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.lang = trip.destination.localLanguageCode || 'en-US';
    utt.rate = 0.85;
    window.speechSynthesis.speak(utt);
  };

  const handleTranslate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transInput.trim() || translating) return;
    setTranslating(true);
    try {
      const res = await fetch('/api/ai/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: trip.slug, text: transInput.trim() }),
      });
      const data = await res.json();
      setTransResult({
        local: data.local || transInput.trim(),
        romanization: data.romanization || '',
        pronunciation: data.pronunciation || '',
      });
    } finally {
      setTranslating(false);
    }
  };

  const handleSaveTranslated = async () => {
    if (!transResult || !transInput.trim()) return;
    const item: PhraseItem = {
      id: `ph-${Date.now().toString(36)}`,
      local: transResult.local,
      romanization: transResult.romanization,
      pronunciation: transResult.pronunciation,
      english: transInput.trim(),
      category: 'Saved',
    };
    await onSavePhrases([item, ...trip.phrases]);
  };

  const handleChatSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;
    const q = chatInput.trim();
    setChatInput('');
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setChatLoading(true);
    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: trip.slug, question: q }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: data.reply || 'Sorry, try asking again!' },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'Offline or unable to reach AI Guide right now.' },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Mode Switcher */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <button
          type="button"
          onClick={() => setSubView('phrases')}
          className={`pt-btn ${subView === 'phrases' ? 'pt-btn-blue' : ''}`}
          style={{ padding: '13px 12px' }}
        >
          <Volume2 size={15} strokeWidth={2.8} /> {trip.destination.localLanguageName}
        </button>
        <button
          type="button"
          onClick={() => setSubView('chat')}
          className={`pt-btn ${subView === 'chat' ? 'pt-btn-lime' : ''}`}
          style={{ padding: '13px 12px' }}
        >
          <MessageCircle size={15} strokeWidth={2.8} /> AI Guide
        </button>
      </div>

      {subView === 'phrases' ? (
        <>
          {/* Quick Translate */}
          <section>
            <h3 className="pt-section-label">Quick Translate → {trip.destination.localLanguageName}</h3>
            <form className="pt-card" onSubmit={handleTranslate} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input
                className="pt-input"
                value={transInput}
                onChange={(e) => setTransInput(e.target.value)}
                placeholder="Type what you want to say..."
              />
              <button type="submit" disabled={translating} className="pt-btn pt-btn-blue" style={{ width: '100%' }}>
                {translating ? 'Translating...' : `Translate to ${trip.destination.localLanguageName}`}
              </button>

              {transResult && (
                <div
                  className="pt-card accent-lime"
                  style={{ marginTop: 4, padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                    <div style={{ fontSize: 22, fontWeight: 900, lineHeight: 1.2 }}>{transResult.local}</div>
                    <button
                      type="button"
                      onClick={() => speak(transResult.local)}
                      className="pt-btn pt-btn-icon"
                      style={{ background: '#ffffff', color: '#111111' }}
                      aria-label="Play audio"
                    >
                      <Volume2 size={17} strokeWidth={2.8} />
                    </button>
                  </div>
                  {transResult.romanization && (
                    <div style={{ fontSize: 13, fontWeight: 800 }}>{transResult.romanization}</div>
                  )}
                  {transResult.pronunciation && (
                    <div style={{ fontSize: 12, fontWeight: 600, opacity: 0.8 }}>
                      Say: {transResult.pronunciation}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={handleSaveTranslated}
                    className="pt-btn"
                    style={{ width: 'fit-content', fontSize: 10, padding: '6px 10px', background: '#ffffff', color: '#111111' }}
                  >
                    <BookmarkPlus size={13} /> Save to Survival Deck
                  </button>
                </div>
              )}
            </form>
          </section>

          {/* Survival Phrase Deck */}
          <section>
            <h3 className="pt-section-label">Survival Deck (Tap to Speak)</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {trip.phrases.length > 0 ? (
                trip.phrases.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => speak(p.local)}
                    className="pt-card interactive"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                        <span style={{ fontSize: 20, fontWeight: 900 }}>{p.local}</span>
                        {p.romanization && p.romanization !== p.local && (
                          <span className="pt-pill" style={{ background: 'var(--accent-lime)', color: '#111111' }}>
                            {p.romanization}
                          </span>
                        )}
                      </div>
                      {p.pronunciation && (
                        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 2 }}>
                          SAY: {p.pronunciation}
                        </div>
                      )}
                      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)' }}>
                        {p.english}
                      </div>
                    </div>
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 10,
                        background: '#111111',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Volume2 size={18} strokeWidth={2.6} />
                    </div>
                  </button>
                ))
              ) : (
                <div className="pt-card" style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                  No saved phrases yet. Use Quick Translate above to build your deck!
                </div>
              )}
            </div>
          </section>
        </>
      ) : (
        /* AI Travel Agent Chat */
        <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {messages.map((m, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start',
                }}
              >
                <div
                  className={`pt-card ${m.role === 'user' ? 'accent-blue' : ''}`}
                  style={{
                    maxWidth: '88%',
                    padding: '12px 14px',
                    fontSize: 13.5,
                    lineHeight: 1.55,
                    fontWeight: 600,
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {chatLoading && (
              <div className="pt-card" style={{ width: 'fit-content', padding: '10px 14px', fontSize: 12, fontWeight: 800 }}>
                Thinking...
              </div>
            )}
          </div>

          {/* One-tap starter prompts */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
            {[
              `Rainy afternoon ideas in ${trip.destination.city}`,
              `Best local dinner spot near our stay`,
              `Best way to get from the airport`,
            ].map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={chatLoading}
                onClick={() => setChatInput(prompt)}
                className="pt-pill"
                style={{ cursor: 'pointer', fontSize: 10 }}
              >
                {prompt}
              </button>
            ))}
          </div>

          <form onSubmit={handleChatSend} style={{ display: 'flex', gap: 8, marginTop: 4 }}>
            <input
              className="pt-input"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={`Ask anything about ${trip.destination.city}...`}
            />
            <button
              type="submit"
              disabled={chatLoading || !chatInput.trim()}
              className="pt-btn pt-btn-lime pt-btn-icon"
              style={{ width: 46, height: 46 }}
              aria-label="Send question"
            >
              <ArrowUp size={20} strokeWidth={3} />
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
