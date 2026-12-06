'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownLeft, ArrowRight, Dices, Pencil, Plus, Receipt, RotateCcw, Trash2, X } from 'lucide-react';
import { ExpenseItem, PublicTrip } from '@/lib/types';
import { computeBalances, formatMoney } from '@/lib/finance';
import { getCurrencyForCountry } from '@/lib/countryMeta';
import { OTHER_CURRENCIES, POPULAR_CURRENCIES } from '@/lib/currencies';
import WhoPaysMiniGame from './WhoPaysMiniGame';

interface BudgetTabProps {
  trip: PublicTrip;
  onSaveExpenses: (expenses: ExpenseItem[]) => Promise<void>;
}

const KNOWN_CURRENCIES = new Map(
  [...POPULAR_CURRENCIES, ...OTHER_CURRENCIES].map((c) => [c.code, c.name])
);

export default function BudgetTab({ trip, onSaveExpenses }: BudgetTabProps) {
  const [showWheel, setShowWheel] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Add / Edit Expense form
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState(trip.homeCurrency);
  const [paidBy, setPaidBy] = useState(trip.travelers[0]?.name || 'Me');
  const [splitAmong, setSplitAmong] = useState<string[]>(trip.travelers.map((t) => t.name));
  const [isSettlement, setIsSettlement] = useState(false);
  const [selectedRate, setSelectedRate] = useState<number>(1);
  const [loadingRate, setLoadingRate] = useState(false);
  const [savingExpense, setSavingExpense] = useState(false);

  // Instant-delete Undo toast state
  const [undoEntry, setUndoEntry] = useState<{ item: ExpenseItem; index: number } | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  const mappedCurrency = getCurrencyForCountry(trip.destination.countryCode);
  const localCurrency =
    (!trip.destination.localCurrency || trip.destination.localCurrency === 'USD') &&
    mappedCurrency &&
    mappedCurrency !== 'USD'
      ? mappedCurrency
      : trip.destination.localCurrency || mappedCurrency || 'USD';

  const hasForeignCurrency = localCurrency !== trip.homeCurrency;

  // Fetch live rate whenever the modal's selected currency differs from trip.homeCurrency
  useEffect(() => {
    if (currency === trip.homeCurrency) {
      setSelectedRate(1);
      setLoadingRate(false);
      return;
    }

    let cancelled = false;
    setLoadingRate(true);
    fetch(
      `/api/rates?from=${encodeURIComponent(currency)}&to=${encodeURIComponent(trip.homeCurrency)}`
    )
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled && typeof d.rate === 'number' && d.rate > 0) {
          setSelectedRate(d.rate);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingRate(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currency, trip.homeCurrency]);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    };
  }, []);

  const { balances, totalSpent, settlements } = useMemo(
    () => computeBalances(trip.travelers, trip.expenses),
    [trip.travelers, trip.expenses]
  );

  const maxAbs = useMemo(
    () => Math.max(...balances.map((b) => Math.abs(b.net)), 1),
    [balances]
  );

  const nextPayers = useMemo(() => {
    if (balances.length === 0) return [];
    const minNet = Math.min(...balances.map((b) => b.net));
    return balances.filter((b) => Math.abs(b.net - minNet) < 0.01);
  }, [balances]);

  const sortedExpenses = useMemo(
    () => [...trip.expenses].sort((a, b) => b.date.localeCompare(a.date)),
    [trip.expenses]
  );

  const toggleSplitMember = (name: string) => {
    setSplitAmong((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]
    );
  };

  const openAddModal = () => {
    setEditingId(null);
    setTitle('');
    setDate(new Date().toISOString().slice(0, 10));
    setAmount('');
    setCurrency(hasForeignCurrency ? localCurrency : trip.homeCurrency);
    setPaidBy(trip.travelers[0]?.name || 'Me');
    setSplitAmong(trip.travelers.map((t) => t.name));
    setIsSettlement(false);
    setShowEditor(true);
  };

  const openEditModal = (expense: ExpenseItem) => {
    setEditingId(expense.id);
    setTitle(expense.title);
    setDate(expense.date || new Date().toISOString().slice(0, 10));
    if (expense.originalAmount && expense.originalCurrency) {
      setAmount(String(expense.originalAmount));
      setCurrency(expense.originalCurrency);
    } else {
      setAmount(String(expense.amount));
      setCurrency(trip.homeCurrency);
    }
    setPaidBy(expense.paidBy || trip.travelers[0]?.name || 'Me');
    setSplitAmong(
      expense.splitAmong && expense.splitAmong.length > 0
        ? expense.splitAmong
        : trip.travelers.map((t) => t.name)
    );
    setIsSettlement(Boolean(expense.isSettlement));
    setShowEditor(true);
  };

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(amount);
    if (!title.trim() || isNaN(numeric) || numeric <= 0 || savingExpense) return;

    setSavingExpense(true);
    try {
      const existing = editingId ? trip.expenses.find((item) => item.id === editingId) : undefined;

      let rateToUse = selectedRate;
      if (currency !== trip.homeCurrency && loadingRate) {
        try {
          const res = await fetch(
            `/api/rates?from=${encodeURIComponent(currency)}&to=${encodeURIComponent(trip.homeCurrency)}`
          );
          const data = await res.json();
          if (typeof data.rate === 'number' && data.rate > 0) {
            rateToUse = data.rate;
          }
        } catch {
          // keep current selectedRate
        }
      }

      const convertedAmount =
        currency !== trip.homeCurrency
          ? Math.round(numeric * rateToUse * 100) / 100
          : numeric;

      const item: ExpenseItem = {
        id: existing?.id || `exp-${Date.now().toString(36)}`,
        title: title.trim(),
        date: date || new Date().toISOString().slice(0, 10),
        paidBy,
        amount: convertedAmount,
        originalAmount: currency !== trip.homeCurrency ? numeric : undefined,
        originalCurrency: currency !== trip.homeCurrency ? currency : undefined,
        splitAmong: splitAmong.length > 0 ? splitAmong : trip.travelers.map((t) => t.name),
        isSettlement,
      };

      const nextExpenses = existing
        ? trip.expenses.map((ex) => (ex.id === existing.id ? item : ex))
        : [item, ...trip.expenses];

      await onSaveExpenses(nextExpenses);
      setEditingId(null);
      setShowEditor(false);
    } finally {
      setSavingExpense(false);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    const idx = trip.expenses.findIndex((e) => e.id === id);
    if (idx === -1) return;
    const removed = trip.expenses[idx];

    if (editingId === id) {
      setEditingId(null);
      setShowEditor(false);
    }

    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    setUndoEntry({ item: removed, index: idx });
    undoTimerRef.current = window.setTimeout(() => {
      setUndoEntry(null);
    }, 6500);

    await onSaveExpenses(trip.expenses.filter((e) => e.id !== id));
  };

  const handleUndoDelete = async () => {
    if (!undoEntry) return;
    if (undoTimerRef.current) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    const { item, index } = undoEntry;
    setUndoEntry(null);

    if (trip.expenses.some((e) => e.id === item.id)) return;
    const next = [...trip.expenses];
    const insertAt = Math.min(Math.max(index, 0), next.length);
    next.splice(insertAt, 0, item);
    await onSaveExpenses(next);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Total & Quick Log Header */}
      <div className="pt-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            TOTAL GROUP SPEND
          </div>
          <div className="pt-heading" style={{ fontSize: 28, marginTop: 2 }}>
            {formatMoney(totalSpent, trip.homeCurrency)}
          </div>
        </div>
        <button type="button" onClick={openAddModal} className="pt-btn pt-btn-pink">
          <Plus size={15} strokeWidth={3} /> Log Spend
        </button>
      </div>

      {/* Live Balances Bar Chart */}
      <section>
        <h3 className="pt-section-label">Live Balances</h3>
        <div className="pt-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {balances.map((b) => {
            const isOwed = b.net > 0.01;
            const isOwe = b.net < -0.01;
            const pct = (Math.abs(b.net) / maxAbs) * 50;
            return (
              <div key={b.name} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className="pt-pill" style={{ background: 'var(--accent-blue)', color: 'var(--text-on-accent)' }}>
                    {b.name}
                  </span>
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 900,
                      fontVariantNumeric: 'tabular-nums',
                      color: isOwed ? 'var(--accent-lime)' : isOwe ? 'var(--accent-pink)' : 'var(--text-muted)',
                    }}
                  >
                    {b.net > 0 ? '+' : ''}
                    {formatMoney(b.net, trip.homeCurrency)}
                  </span>
                </div>

                <div
                  style={{
                    height: 14,
                    width: '100%',
                    borderRadius: 999,
                    background: 'var(--bg-subtle)',
                    border: '1.5px solid var(--border-color)',
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: 0,
                      bottom: 0,
                      width: 2,
                      background: 'var(--border-color)',
                      zIndex: 2,
                    }}
                  />
                  {isOwed && (
                    <div
                      style={{
                        position: 'absolute',
                        left: '50%',
                        top: 0,
                        bottom: 0,
                        width: `${pct}%`,
                        background: 'var(--accent-lime)',
                      }}
                    />
                  )}
                  {isOwe && (
                    <div
                      style={{
                        position: 'absolute',
                        right: '50%',
                        top: 0,
                        bottom: 0,
                        width: `${pct}%`,
                        background: 'var(--accent-pink)',
                      }}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Suggested Next Payer + Weighted Who Pays? Wheel */}
      {balances.length > 1 && (
        <button
          type="button"
          onClick={() => setShowWheel(true)}
          className="pt-card interactive accent-lime"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 14,
            textAlign: 'left',
          }}
        >
          <div>
            <span
              style={{
                display: 'inline-block',
                fontSize: 9,
                fontWeight: 900,
                letterSpacing: '0.1em',
                background: '#ffffff',
                color: '#111111',
                padding: '3px 8px',
                borderRadius: 6,
                border: '1.5px solid #111111',
                marginBottom: 8,
              }}
            >
              NEXT ROUND • TAP TO SPIN WHEEL
            </span>
            <h3 className="pt-heading" style={{ fontSize: 22, color: 'inherit' }}>
              {nextPayers.map((p) => p.name).join(' & ')}
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: 12, fontWeight: 700, opacity: 0.78 }}>
              Launch weighted &ldquo;Who Pays?&rdquo; roulette
            </p>
          </div>
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: 14,
              background: '#ffffff',
              color: '#111111',
              border: '2px solid #111111',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '3px 3px 0 #111111',
              flexShrink: 0,
            }}
          >
            <Dices size={26} strokeWidth={2.6} />
          </div>
        </button>
      )}

      {/* Minimum-Transfer Settlement Plan */}
      {settlements.length > 0 && (
        <section>
          <h3 className="pt-section-label">How to Settle Up</h3>
          <div className="pt-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {settlements.map((s, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  padding: '8px 10px',
                  borderRadius: 10,
                  background: 'var(--bg-subtle)',
                  fontSize: 13,
                  fontWeight: 800,
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  {s.from} <ArrowRight size={14} /> {s.to}
                </span>
                <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {formatMoney(s.amount, trip.homeCurrency)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Ledger Feed */}
      <section>
        <h3 className="pt-section-label">Expense Feed ({sortedExpenses.length})</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {sortedExpenses.length > 0 ? (
            sortedExpenses.map((e) => (
              <div
                key={e.id}
                className="pt-card"
                style={{
                  padding: 14,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 10,
                      border: '2px solid #111111',
                      background: e.isSettlement ? 'var(--accent-lime)' : 'var(--accent-blue)',
                      color: 'var(--text-on-accent)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {e.isSettlement ? <ArrowDownLeft size={17} strokeWidth={2.8} /> : <Receipt size={16} strokeWidth={2.8} />}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {e.title}
                    </div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>
                      {e.date} • Paid by {e.paidBy}
                      {e.originalAmount && e.originalCurrency
                        ? ` (${e.originalAmount.toLocaleString()} ${e.originalCurrency})`
                        : ''}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                  <span style={{ fontSize: 14, fontWeight: 900, fontVariantNumeric: 'tabular-nums', marginRight: 4 }}>
                    {formatMoney(e.amount, trip.homeCurrency)}
                  </span>
                  <button
                    type="button"
                    onClick={() => openEditModal(e)}
                    style={{
                      border: 'none',
                      background: 'none',
                      color: 'var(--text-muted)',
                      padding: 6,
                      borderRadius: 8,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    aria-label={`Edit ${e.title}`}
                    title="Edit expense"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteExpense(e.id)}
                    style={{
                      border: 'none',
                      background: 'none',
                      color: 'var(--text-muted)',
                      padding: 6,
                      borderRadius: 8,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    aria-label={`Delete ${e.title}`}
                    title="Delete expense"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="pt-card" style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
              No expenses logged yet. Tap &ldquo;Log Spend&rdquo; to track group bills in-app!
            </div>
          )}
        </div>
      </section>

      {/* Add / Edit Expense Modal */}
      {showEditor && (
        <div
          className="pt-modal-backdrop"
          onClick={() => {
            setShowEditor(false);
            setEditingId(null);
          }}
          role="dialog"
          aria-modal="true"
        >
          <form className="pt-modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSaveExpense}>
            <div className="pt-modal-header" style={{ background: 'var(--accent-pink)', color: 'var(--text-on-accent)' }}>
              <h3 className="pt-heading" style={{ fontSize: 18, color: 'inherit' }}>
                {editingId ? 'Edit Expense' : 'Log Group Spend'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowEditor(false);
                  setEditingId(null);
                }}
                className="pt-btn pt-btn-icon"
                style={{ background: '#fff', color: '#111' }}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>
            <div className="pt-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label className="pt-label">What was it for? *</label>
                <input
                  className="pt-input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Dinner, Taxi to Hotel"
                  required
                />
              </div>

              <div>
                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 10 }}>
                  <div>
                    <label className="pt-label">Amount *</label>
                    <input
                      type="number"
                      step="any"
                      inputMode="decimal"
                      className="pt-input"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="0.00"
                      required
                    />
                  </div>
                  <div>
                    <label className="pt-label">Currency</label>
                    <select
                      className="pt-select"
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      aria-label="Expense currency"
                    >
                      <optgroup label="Trip Currencies">
                        {hasForeignCurrency && (
                          <option value={localCurrency}>
                            {localCurrency} — Local ({KNOWN_CURRENCIES.get(localCurrency) || localCurrency})
                          </option>
                        )}
                        <option value={trip.homeCurrency}>
                          {trip.homeCurrency} — Home ({KNOWN_CURRENCIES.get(trip.homeCurrency) || trip.homeCurrency})
                        </option>
                      </optgroup>
                      <optgroup label="Most Common">
                        {POPULAR_CURRENCIES.map((c) => (
                          <option key={`pop-${c.code}`} value={c.code}>
                            {c.code} — {c.name}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="All Currencies">
                        {OTHER_CURRENCIES.map((c) => (
                          <option key={`oth-${c.code}`} value={c.code}>
                            {c.code} — {c.name}
                          </option>
                        ))}
                      </optgroup>
                      {!KNOWN_CURRENCIES.has(currency) &&
                        currency !== trip.homeCurrency &&
                        currency !== localCurrency && (
                          <option value={currency}>{currency}</option>
                        )}
                    </select>
                  </div>
                </div>
                {currency !== trip.homeCurrency && parseFloat(amount) > 0 && (
                  <div
                    style={{
                      marginTop: 6,
                      fontSize: 11,
                      fontWeight: 600,
                      color: 'var(--text-muted)',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {loadingRate
                      ? `Converting ${currency} to ${trip.homeCurrency}…`
                      : `≈ ${formatMoney(Math.round(parseFloat(amount) * selectedRate * 100) / 100, trip.homeCurrency)} in trip currency`}
                  </div>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="pt-label">Date</label>
                  <input
                    type="date"
                    className="pt-input"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </div>
                <div>
                  <label className="pt-label">Paid By</label>
                  <select className="pt-select" value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
                    {trip.travelers.map((t) => (
                      <option key={t.id} value={t.name}>
                        {t.name}
                      </option>
                    ))}
                    {!trip.travelers.some((t) => t.name === paidBy) && paidBy && (
                      <option value={paidBy}>{paidBy}</option>
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="pt-label">Split Among</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {trip.travelers.map((t) => {
                    const active = splitAmong.includes(t.name);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => toggleSplitMember(t.name)}
                        className={`pt-btn ${active ? 'pt-btn-blue' : ''}`}
                        style={{ padding: '7px 12px', fontSize: 11 }}
                      >
                        {t.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 700 }}>
                <input
                  type="checkbox"
                  checked={isSettlement}
                  onChange={(e) => setIsSettlement(e.target.checked)}
                />
                This is a reimbursement / settlement payment
              </label>
            </div>
            <div className="pt-modal-footer" style={{ display: 'flex', gap: 8 }}>
              {editingId && (
                <button
                  type="button"
                  onClick={() => handleDeleteExpense(editingId)}
                  className="pt-btn"
                  style={{ color: 'var(--accent-red)' }}
                >
                  <Trash2 size={14} /> Delete
                </button>
              )}
              <button type="submit" disabled={savingExpense} className="pt-btn pt-btn-primary" style={{ flex: 1 }}>
                {savingExpense ? 'Saving...' : editingId ? 'Save Changes' : 'Save Expense'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Discreet Bottom Undo Bar after deleting an expense */}
      {undoEntry && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            bottom: 'calc(76px + env(safe-area-inset-bottom))',
            left: '50%',
            transform: 'translateX(-50%)',
            width: 'calc(100% - 32px)',
            maxWidth: 428,
            zIndex: 180,
            padding: '10px 12px 10px 14px',
            borderRadius: 'var(--radius-btn)',
            background: 'var(--bg-elevated)',
            color: 'var(--text-primary)',
            border: '1.5px solid var(--border-color)',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.18)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            animation: 'slideUp 0.18s ease',
          }}
        >
          <span
            style={{
              fontSize: 12.5,
              fontWeight: 600,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            Removed &ldquo;{undoEntry.item.title}&rdquo;
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            <button
              type="button"
              onClick={handleUndoDelete}
              className="pt-btn pt-btn-primary"
              style={{ minHeight: 30, padding: '6px 11px', fontSize: 11 }}
            >
              <RotateCcw size={12} strokeWidth={2.8} /> Undo
            </button>
            <button
              type="button"
              onClick={() => {
                if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
                setUndoEntry(null);
              }}
              style={{
                border: 'none',
                background: 'none',
                color: 'var(--text-muted)',
                padding: 4,
                display: 'inline-flex',
              }}
              aria-label="Dismiss undo notice"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {showWheel && <WhoPaysMiniGame attendees={balances} onClose={() => setShowWheel(false)} />}
    </div>
  );
}
