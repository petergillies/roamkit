'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowRight, Dices, Pencil, Plus, Receipt, Trash2, X } from 'lucide-react';
import { ExpenseItem, PublicTrip } from '@/lib/types';
import { computeBalances, formatMoney } from '@/lib/finance';
import { getCurrencyForCountry } from '@/lib/countryMeta';
import WhoPaysMiniGame from './WhoPaysMiniGame';

interface BudgetTabProps {
  trip: PublicTrip;
  onSaveExpenses: (expenses: ExpenseItem[]) => Promise<void>;
}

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
  const [localToHomeRate, setLocalToHomeRate] = useState<number>(1);

  const mappedCurrency = getCurrencyForCountry(trip.destination.countryCode);
  const localCurrency =
    (!trip.destination.localCurrency || trip.destination.localCurrency === 'USD') &&
    mappedCurrency &&
    mappedCurrency !== 'USD'
      ? mappedCurrency
      : trip.destination.localCurrency || mappedCurrency || 'USD';

  const hasForeignCurrency = localCurrency !== trip.homeCurrency;

  useEffect(() => {
    if (!hasForeignCurrency) return;
    fetch(
      `/api/rates?from=${encodeURIComponent(localCurrency)}&to=${encodeURIComponent(trip.homeCurrency)}`
    )
      .then((r) => r.json())
      .then((d) => {
        if (typeof d.rate === 'number' && d.rate > 0) setLocalToHomeRate(d.rate);
      })
      .catch(() => {});
  }, [hasForeignCurrency, localCurrency, trip.homeCurrency]);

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
    setCurrency(trip.homeCurrency);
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
    if (!title.trim() || isNaN(numeric) || numeric <= 0) return;

    const existing = editingId ? trip.expenses.find((item) => item.id === editingId) : undefined;

    let convertedAmount = numeric;
    if (currency === localCurrency && hasForeignCurrency) {
      convertedAmount = Math.round(numeric * localToHomeRate * 100) / 100;
    } else if (
      currency !== trip.homeCurrency &&
      existing?.originalCurrency === currency &&
      existing.originalAmount &&
      existing.originalAmount > 0
    ) {
      // Preserve historical conversion ratio if editing an expense in a third currency
      const ratio = existing.amount / existing.originalAmount;
      convertedAmount = Math.round(numeric * ratio * 100) / 100;
    }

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
  };

  const handleDeleteExpense = async (id: string) => {
    await onSaveExpenses(trip.expenses.filter((e) => e.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setShowEditor(false);
    }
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
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <h3 className="pt-section-label" style={{ margin: 0 }}>
            Expense Feed ({sortedExpenses.length})
          </h3>
          {sortedExpenses.length > 0 && (
            <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)' }}>
              Tap an entry to edit
            </span>
          )}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {sortedExpenses.length > 0 ? (
            sortedExpenses.map((e) => (
              <div
                key={e.id}
                role="button"
                tabIndex={0}
                onClick={() => openEditModal(e)}
                onKeyDown={(ev) => {
                  if (ev.key === 'Enter' || ev.key === ' ') {
                    ev.preventDefault();
                    openEditModal(e);
                  }
                }}
                className="pt-card interactive"
                style={{
                  padding: 14,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  cursor: 'pointer',
                }}
                aria-label={`Edit ${e.title}`}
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
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                  <span style={{ fontSize: 14, fontWeight: 900, fontVariantNumeric: 'tabular-nums' }}>
                    {formatMoney(e.amount, trip.homeCurrency)}
                  </span>
                  <Pencil size={13} style={{ color: 'var(--text-muted)' }} aria-hidden="true" />
                  <button
                    type="button"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      handleDeleteExpense(e.id);
                    }}
                    style={{ border: 'none', background: 'none', color: 'var(--text-muted)', padding: 4 }}
                    aria-label="Delete expense"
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

              <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 1fr', gap: 10 }}>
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
                  <select className="pt-select" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                    <option value={trip.homeCurrency}>{trip.homeCurrency} (Home)</option>
                    {hasForeignCurrency && (
                      <option value={localCurrency}>
                        {localCurrency} (Local)
                      </option>
                    )}
                    {currency !== trip.homeCurrency && currency !== localCurrency && (
                      <option value={currency}>{currency}</option>
                    )}
                  </select>
                </div>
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
              <button type="submit" className="pt-btn pt-btn-primary" style={{ flex: 1 }}>
                {editingId ? 'Save Changes' : 'Save Expense'}
              </button>
            </div>
          </form>
        </div>
      )}

      {showWheel && <WhoPaysMiniGame attendees={balances} onClose={() => setShowWheel(false)} />}
    </div>
  );
}
