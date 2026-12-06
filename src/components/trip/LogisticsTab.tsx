'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  CheckSquare,
  ExternalLink,
  Hotel,
  Loader2,
  MapPin,
  Plane,
  Plus,
  RefreshCw,
  Search,
  Square,
  Trash2,
  Wifi,
  X,
} from 'lucide-react';
import { ChecklistItem, FlightInfo, InfoCard, PublicTrip, StayInfo } from '@/lib/types';
import { buildMapLinks, buildTaxiCard, getFlightTrackerUrl } from '@/lib/countryMeta';
import SmartAddressInput, { AddressSuggestion } from '@/components/shared/SmartAddressInput';

interface LogisticsTabProps {
  trip: PublicTrip;
  onOpenCard: (card: InfoCard) => void;
  onUpdateTrip: (patch: Partial<PublicTrip>) => Promise<void>;
}

function formatCheckedTime(iso?: string): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export default function LogisticsTab({ trip, onOpenCard, onUpdateTrip }: LogisticsTabProps) {
  const [newCheckText, setNewCheckText] = useState('');
  const [showAddFlight, setShowAddFlight] = useState(false);
  const [showAddStay, setShowAddStay] = useState(false);

  // Flight form + smart lookup state
  const [flNum, setFlNum] = useState('');
  const [flAirline, setFlAirline] = useState('');
  const [flLabel, setFlLabel] = useState('');
  const [flOrigin, setFlOrigin] = useState('');
  const [flOriginCity, setFlOriginCity] = useState('');
  const [flDest, setFlDest] = useState('');
  const [flDestCity, setFlDestCity] = useState('');
  const [flDate, setFlDate] = useState(trip.startDate);
  const [flArrDate, setFlArrDate] = useState(trip.startDate);
  const [flDepTime, setFlDepTime] = useState('09:00');
  const [flArrTime, setFlArrTime] = useState('18:00');
  const [flTerminal, setFlTerminal] = useState('');
  const [flGate, setFlGate] = useState('');
  const [flArrTerminal, setFlArrTerminal] = useState('');
  const [flStatus, setFlStatus] = useState('Scheduled');
  const [flStatusNote, setFlStatusNote] = useState('');
  const [flCheckedAt, setFlCheckedAt] = useState('');
  const [lookingUpFlight, setLookingUpFlight] = useState(false);
  const [lookupFeedback, setLookupFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [checkingFlightId, setCheckingFlightId] = useState<string | null>(null);

  // Stay form + smart address state
  const [stName, setStName] = useState('');
  const [stAddr, setStAddr] = useState('');
  const [stArea, setStArea] = useState('');
  const [stLat, setStLat] = useState<number | undefined>(undefined);
  const [stLng, setStLng] = useState<number | undefined>(undefined);
  const [stCheckIn, setStCheckIn] = useState('');
  const [stDoor, setStDoor] = useState('');
  const [stWifi, setStWifi] = useState('');
  const [stUrl, setStUrl] = useState('');
  const [savingStay, setSavingStay] = useState(false);

  const toggleCheck = async (id: string) => {
    const next = trip.checklist.map((c) => (c.id === id ? { ...c, done: !c.done } : c));
    await onUpdateTrip({ checklist: next });
  };

  const addCheckItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCheckText.trim()) return;
    const item: ChecklistItem = {
      id: `chk-${Date.now().toString(36)}`,
      text: newCheckText.trim(),
      category: 'before',
      done: false,
    };
    await onUpdateTrip({ checklist: [...trip.checklist, item] });
    setNewCheckText('');
  };

  const deleteCheckItem = async (id: string) => {
    await onUpdateTrip({ checklist: trip.checklist.filter((c) => c.id !== id) });
  };

  const resetFlightForm = () => {
    setFlNum('');
    setFlAirline('');
    setFlLabel('');
    setFlOrigin('');
    setFlOriginCity('');
    setFlDest('');
    setFlDestCity('');
    setFlDate(trip.startDate);
    setFlArrDate(trip.startDate);
    setFlDepTime('09:00');
    setFlArrTime('18:00');
    setFlTerminal('');
    setFlGate('');
    setFlArrTerminal('');
    setFlStatus('Scheduled');
    setFlStatusNote('');
    setFlCheckedAt('');
    setLookupFeedback(null);
  };

  const handleLookupFlight = async () => {
    const query = flNum.trim();
    if (!query || lookingUpFlight) return;

    setLookingUpFlight(true);
    setLookupFeedback(null);
    try {
      const params = new URLSearchParams({
        flight: query,
        date: flDate || trip.startDate,
        destCity: trip.destination.city,
      });
      const res = await fetch(`/api/flights/lookup?${params.toString()}`);
      const data = await res.json();

      if (!res.ok || !data.found || !data.flight) {
        if (data.airline && !flAirline) setFlAirline(data.airline);
        setLookupFeedback({
          ok: false,
          text: data.error || 'Could not find that flight automatically. You can still enter it manually.',
        });
        return;
      }

      const f = data.flight;
      setFlNum(f.flightNumber || query.toUpperCase());
      setFlAirline(f.airline || '');
      setFlOrigin(f.originCode || '');
      setFlOriginCity(f.originCity || f.originCode || '');
      setFlDest(f.destCode || '');
      setFlDestCity(f.destCity || f.destCode || '');
      setFlDate(f.depDate || flDate);
      setFlArrDate(f.arrDate || f.depDate || flDate);
      setFlDepTime(f.depTime || '09:00');
      setFlArrTime(f.arrTime || '12:00');
      setFlTerminal(f.terminal || '');
      setFlGate(f.gate || '');
      setFlArrTerminal(f.arrTerminal || '');
      setFlStatus(f.status || 'Scheduled');
      setFlStatusNote(f.statusNote || '');
      setFlCheckedAt(data.checkedAt || new Date().toISOString());

      setLookupFeedback({
        ok: true,
        text: `Found ${f.airline} ${f.flightNumber} · ${f.originCode} → ${f.destCode} (${f.depTime}–${f.arrTime})`,
      });
    } catch {
      setLookupFeedback({
        ok: false,
        text: 'Network error checking flight. You can still enter details manually.',
      });
    } finally {
      setLookingUpFlight(false);
    }
  };

  const handleCheckSavedFlight = async (flight: FlightInfo) => {
    if (checkingFlightId) return;
    setCheckingFlightId(flight.id);
    try {
      const params = new URLSearchParams({
        flight: flight.flightNumber,
        date: flight.depDate || trip.startDate,
        destCity: trip.destination.city,
      });
      const res = await fetch(`/api/flights/lookup?${params.toString()}`);
      const data = await res.json();
      if (res.ok && data.found && data.flight) {
        const live = data.flight;
        const updated: FlightInfo = {
          ...flight,
          airline: live.airline || flight.airline,
          originCode: live.originCode || flight.originCode,
          originCity: live.originCity || flight.originCity,
          destCode: live.destCode || flight.destCode,
          destCity: live.destCity || flight.destCity,
          depTime: live.depTime || flight.depTime,
          arrDate: live.arrDate || flight.arrDate,
          arrTime: live.arrTime || flight.arrTime,
          terminal: live.terminal || flight.terminal,
          gate: live.gate || flight.gate,
          arrTerminal: live.arrTerminal || flight.arrTerminal,
          status: live.status || flight.status || 'Scheduled',
          statusNote: live.statusNote || flight.statusNote,
          lastCheckedAt: data.checkedAt || new Date().toISOString(),
        };
        await onUpdateTrip({
          flights: trip.flights.map((item) => (item.id === flight.id ? updated : item)),
        });
      }
    } catch {
      // ignore silently
    } finally {
      setCheckingFlightId(null);
    }
  };

  const handleAddFlight = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!flNum.trim() || !flOrigin.trim() || !flDest.trim()) return;
    const originCode = flOrigin.trim().toUpperCase().slice(0, 4);
    const destCode = flDest.trim().toUpperCase().slice(0, 4);
    const flight: FlightInfo = {
      id: `fl-${Date.now().toString(36)}`,
      travelerLabel: flLabel.trim() || 'Group',
      airline: flAirline.trim() || 'Airline',
      flightNumber: flNum.trim().toUpperCase().replace(/\s+/g, ''),
      originCode,
      originCity: flOriginCity.trim() || originCode,
      destCode,
      destCity: flDestCity.trim() || destCode,
      depDate: flDate,
      depTime: flDepTime,
      arrDate: flArrDate || flDate,
      arrTime: flArrTime,
      terminal: flTerminal.trim() || undefined,
      gate: flGate.trim() || undefined,
      arrTerminal: flArrTerminal.trim() || undefined,
      status: flStatus.trim() || 'Scheduled',
      statusNote: flStatusNote.trim() || undefined,
      lastCheckedAt: flCheckedAt || undefined,
    };
    await onUpdateTrip({ flights: [...trip.flights, flight] });
    resetFlightForm();
    setShowAddFlight(false);
  };

  const handlePickStayAddress = (item: AddressSuggestion) => {
    setStAddr(item.fullAddress);
    setStArea(item.area || '');
    setStLat(item.lat);
    setStLng(item.lng);
    if (!stName.trim() && item.name) {
      setStName(item.name);
    }
  };

  const resetStayForm = () => {
    setStName('');
    setStAddr('');
    setStArea('');
    setStLat(undefined);
    setStLng(undefined);
    setStCheckIn('');
    setStDoor('');
    setStWifi('');
    setStUrl('');
  };

  const handleAddStay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stName.trim() || !stAddr.trim() || savingStay) return;

    setSavingStay(true);
    try {
      let lat = stLat;
      let lng = stLng;
      let resolvedAddress = stAddr.trim();

      // If user didn't pick a dropdown suggestion, geocode once so the map pin lands accurately
      if (lat === undefined || lng === undefined) {
        try {
          const params = new URLSearchParams({
            mode: 'address',
            q: resolvedAddress,
            lat: String(trip.destination.lat),
            lng: String(trip.destination.lng),
            city: trip.destination.city,
            country: trip.destination.country,
            countryCode: trip.destination.countryCode,
          });
          const res = await fetch(`/api/geocode?${params.toString()}`);
          if (res.ok) {
            const data = await res.json();
            if (data.results?.[0]) {
              lat = data.results[0].lat;
              lng = data.results[0].lng;
            }
          }
        } catch {
          // fallback to destination center
        }
      }

      const stay: StayInfo = {
        id: `stay-${Date.now().toString(36)}`,
        name: stName.trim(),
        address: resolvedAddress,
        neighborhood: stArea || undefined,
        checkIn: stCheckIn.trim() || undefined,
        doorCode: stDoor.trim() || undefined,
        wifiPassword: stWifi.trim() || undefined,
        bookingUrl: stUrl.trim() || undefined,
        lat: lat ?? trip.destination.lat,
        lng: lng ?? trip.destination.lng,
      };
      await onUpdateTrip({ stays: [...trip.stays, stay] });
      resetStayForm();
      setShowAddStay(false);
    } finally {
      setSavingStay(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Stays Section */}
      <section>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <h3 className="pt-section-label" style={{ margin: 0 }}>
            Your Base ({trip.stays.length})
          </h3>
          <button
            type="button"
            onClick={() => {
              resetStayForm();
              setShowAddStay(true);
            }}
            className="pt-btn"
            style={{ padding: '6px 10px', fontSize: 10 }}
          >
            <Plus size={13} strokeWidth={3} /> Add Stay
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {trip.stays.length > 0 ? (
            trip.stays.map((stay) => {
              const mapLinks = buildMapLinks(stay.address, trip.destination.countryCode, stay.lat, stay.lng);
              return (
                <div key={stay.id} className="pt-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                    <div style={{ minWidth: 0 }}>
                      <h4 className="pt-heading" style={{ fontSize: 20 }}>
                        {stay.name}
                      </h4>
                      {stay.checkIn && (
                        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginTop: 3 }}>
                          In: {stay.checkIn} {stay.checkOut ? `• Out: ${stay.checkOut}` : ''}
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      <div
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: 12,
                          background: 'var(--accent-blue)',
                          color: 'var(--text-on-accent)',
                          border: '2px solid #111111',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Hotel size={19} strokeWidth={2.8} />
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateTrip({ stays: trip.stays.filter((s) => s.id !== stay.id) })
                        }
                        className="pt-btn pt-btn-icon"
                        style={{ width: 32, height: 32, minHeight: 32, color: 'var(--text-muted)' }}
                        aria-label={`Remove ${stay.name}`}
                        title="Remove accommodation"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <div style={{ padding: 12, borderRadius: 10, background: 'var(--bg-subtle)' }}>
                    <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4, marginBottom: 3 }}>
                      <MapPin size={11} /> ADDRESS
                    </div>
                    <div style={{ fontSize: 13.5, fontWeight: 800 }}>{stay.address}</div>
                    {stay.localAddress && (
                      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', marginTop: 4 }}>
                        {stay.localAddress}
                      </div>
                    )}
                  </div>

                  {(stay.wifiName || stay.wifiPassword || stay.doorCode) && (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      {(stay.wifiName || stay.wifiPassword) && (
                        <div style={{ padding: 10, borderRadius: 10, background: 'var(--bg-subtle)', fontSize: 12 }}>
                          <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Wifi size={10} /> WI-FI
                          </div>
                          <div style={{ fontWeight: 800, marginTop: 2 }}>{stay.wifiName || 'Network'}</div>
                          {stay.wifiPassword && <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{stay.wifiPassword}</div>}
                        </div>
                      )}
                      {stay.doorCode && (
                        <div style={{ padding: 10, borderRadius: 10, background: 'var(--bg-subtle)', fontSize: 12 }}>
                          <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--text-muted)' }}>DOOR / CHECK-IN</div>
                          <div style={{ fontWeight: 800, marginTop: 2 }}>{stay.doorCode}</div>
                        </div>
                      )}
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    {mapLinks.slice(0, 2).map((link, idx) => (
                      <a
                        key={link.label}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`pt-btn ${idx === 0 ? 'pt-btn-yellow' : 'pt-btn-lime'}`}
                        style={{ fontSize: 11 }}
                      >
                        {link.label} <ExternalLink size={11} />
                      </a>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenCard(
                          buildTaxiCard(stay.name, stay.address, trip.destination, stay.localAddress)
                        )
                      }
                      className="pt-btn pt-btn-blue"
                      style={{ flex: 1, fontSize: 11 }}
                    >
                      🚕 Show Taxi Card
                    </button>
                    {stay.bookingUrl && (
                      <a
                        href={stay.bookingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pt-btn pt-btn-pink"
                        style={{ flex: 1, fontSize: 11 }}
                      >
                        Booking <ExternalLink size={11} />
                      </a>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="pt-card" style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
              No accommodation added yet. Tap &ldquo;Add Stay&rdquo; to store address, Wi-Fi, and taxi card.
            </div>
          )}
        </div>
      </section>

      {/* Flights Section */}
      <section>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <h3 className="pt-section-label" style={{ margin: 0 }}>
            Flights ({trip.flights.length})
          </h3>
          <button
            type="button"
            onClick={() => {
              resetFlightForm();
              setShowAddFlight(true);
            }}
            className="pt-btn"
            style={{ padding: '6px 10px', fontSize: 10 }}
          >
            <Plus size={13} strokeWidth={3} /> Add Flight
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {trip.flights.length > 0 ? (
            trip.flights.map((f) => {
              const isChecking = checkingFlightId === f.id;
              const statusLower = (f.status || '').toLowerCase();
              const statusBg = statusLower.includes('delay') || statusLower.includes('cancel')
                ? 'var(--accent-pink)'
                : statusLower.includes('on time') || statusLower.includes('landed') || statusLower.includes('en route')
                ? 'var(--accent-lime)'
                : 'var(--bg-subtle)';
              const statusColor =
                statusBg === 'var(--bg-subtle)' ? 'var(--text-secondary)' : 'var(--text-on-accent)';

              return (
                <div key={f.id} className="pt-card no-pad" style={{ overflow: 'hidden' }}>
                  <div
                    style={{
                      padding: '12px 14px',
                      borderBottom: 'var(--border-width) solid var(--border-subtle)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 14, fontWeight: 900 }}>
                          {f.airline} {f.flightNumber}
                        </span>
                        {f.status && (
                          <span className="pt-pill" style={{ background: statusBg, color: statusColor }}>
                            {f.status}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', marginTop: 2 }}>
                        {f.travelerLabel}
                        {f.lastCheckedAt ? ` · Checked ${formatCheckedTime(f.lastCheckedAt)}` : ''}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                      <button
                        type="button"
                        onClick={() => handleCheckSavedFlight(f)}
                        disabled={isChecking}
                        className="pt-btn pt-btn-icon"
                        style={{ width: 32, height: 32, minHeight: 32 }}
                        title="Check live flight status & schedule"
                        aria-label={`Check status for ${f.flightNumber}`}
                      >
                        <RefreshCw size={13} className={isChecking ? 'pt-spin' : ''} />
                      </button>
                      <a
                        href={getFlightTrackerUrl(f.flightNumber)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pt-btn pt-btn-pink"
                        style={{ padding: '6px 10px', fontSize: 10, minHeight: 32 }}
                      >
                        Track <ExternalLink size={11} />
                      </a>
                      <button
                        type="button"
                        onClick={() => onUpdateTrip({ flights: trip.flights.filter((x) => x.id !== f.id) })}
                        className="pt-btn pt-btn-icon"
                        style={{ width: 32, height: 32, minHeight: 32, color: 'var(--text-muted)' }}
                        aria-label="Remove flight"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span className="pt-heading" style={{ fontSize: 34 }}>{f.originCode}</span>
                      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 12px' }}>
                        <div style={{ flex: 1, height: 2, background: 'var(--border-subtle)' }} />
                        <Plane size={18} strokeWidth={2.8} style={{ margin: '0 8px' }} />
                        <div style={{ flex: 1, height: 2, background: 'var(--border-subtle)' }} />
                      </div>
                      <span className="pt-heading" style={{ fontSize: 34 }}>{f.destCode}</span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <div className="pt-card accent-lime" style={{ padding: 10 }}>
                        <div style={{ fontSize: 9, fontWeight: 800, opacity: 0.7 }}>{f.originCity} · {f.depDate}</div>
                        <div style={{ fontSize: 22, fontWeight: 900, marginTop: 2 }}>{f.depTime}</div>
                        {(f.terminal || f.gate) && (
                          <div style={{ fontSize: 10, fontWeight: 800, marginTop: 2 }}>
                            {f.terminal ? `Terminal ${f.terminal}` : ''}
                            {f.terminal && f.gate ? ' · ' : ''}
                            {f.gate ? `Gate ${f.gate}` : ''}
                          </div>
                        )}
                      </div>
                      <div className="pt-card accent-blue" style={{ padding: 10 }}>
                        <div style={{ fontSize: 9, fontWeight: 800, opacity: 0.7 }}>{f.destCity} · {f.arrDate}</div>
                        <div style={{ fontSize: 22, fontWeight: 900, marginTop: 2 }}>{f.arrTime}</div>
                        {f.arrTerminal && <div style={{ fontSize: 10, fontWeight: 800, marginTop: 2 }}>Terminal {f.arrTerminal}</div>}
                      </div>
                    </div>

                    {f.statusNote && (
                      <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-secondary)' }}>
                        {f.statusNote}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="pt-card" style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
              No flights added yet. Enter a flight number to auto-fill route, times, and live status.
            </div>
          )}
        </div>
      </section>

      {/* Pre-Trip & Arrival Checklist */}
      <section>
        <h3 className="pt-section-label">Trip Checklist</h3>
        <div className="pt-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {trip.checklist.map((item) => (
            <div
              key={item.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                paddingBottom: 8,
                borderBottom: '1px solid var(--border-subtle)',
              }}
            >
              <button
                type="button"
                onClick={() => toggleCheck(item.id)}
                style={{
                  border: 'none',
                  background: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  textAlign: 'left',
                  flex: 1,
                  color: item.done ? 'var(--text-muted)' : 'var(--text-primary)',
                  textDecoration: item.done ? 'line-through' : 'none',
                  fontSize: 13.5,
                  fontWeight: 700,
                }}
              >
                {item.done ? (
                  <CheckSquare size={18} color="var(--accent-lime)" strokeWidth={2.8} />
                ) : (
                  <Square size={18} strokeWidth={2.5} />
                )}
                <span>{item.text}</span>
              </button>
              <button
                type="button"
                onClick={() => deleteCheckItem(item.id)}
                style={{ border: 'none', background: 'none', color: 'var(--text-muted)' }}
                aria-label="Delete item"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}

          <form onSubmit={addCheckItem} style={{ display: 'flex', gap: 8, marginTop: 4 }}>
            <input
              className="pt-input"
              value={newCheckText}
              onChange={(e) => setNewCheckText(e.target.value)}
              placeholder="Add checklist item (e.g. Travel adapter)..."
              style={{ padding: '9px 12px', fontSize: 13 }}
            />
            <button type="submit" className="pt-btn pt-btn-lime pt-btn-icon">
              <Plus size={16} strokeWidth={3} />
            </button>
          </form>
        </div>
      </section>

      {/* Smart Add Flight Modal */}
      {showAddFlight && (
        <div className="pt-modal-backdrop" onClick={() => setShowAddFlight(false)} role="dialog" aria-modal="true">
          <form className="pt-modal" onClick={(e) => e.stopPropagation()} onSubmit={handleAddFlight}>
            <div className="pt-modal-header" style={{ background: 'var(--accent-blue)', color: 'var(--text-on-accent)' }}>
              <h3 className="pt-heading" style={{ fontSize: 18, color: 'inherit' }}>Add Flight</h3>
              <button type="button" onClick={() => setShowAddFlight(false)} className="pt-btn pt-btn-icon" style={{ background: '#fff', color: '#111' }}>
                <X size={18} />
              </button>
            </div>
            <div className="pt-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {/* Smart Flight Search Bar */}
              <div
                style={{
                  padding: 12,
                  borderRadius: 12,
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ fontSize: 10.5, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                  Smart Flight Lookup
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8, alignItems: 'end' }}>
                  <div>
                    <label className="pt-label">Flight # *</label>
                    <input
                      className="pt-input"
                      value={flNum}
                      onChange={(e) => setFlNum(e.target.value.toUpperCase())}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && flNum.trim() && !flOrigin.trim()) {
                          e.preventDefault();
                          handleLookupFlight();
                        }
                      }}
                      placeholder="e.g. FJ910"
                      style={{ fontFamily: 'var(--font-mono)', textTransform: 'uppercase' }}
                      required
                    />
                  </div>
                  <div>
                    <label className="pt-label">Date</label>
                    <input
                      type="date"
                      className="pt-input"
                      value={flDate}
                      onChange={(e) => {
                        setFlDate(e.target.value);
                        if (!flArrDate || flArrDate === flDate) setFlArrDate(e.target.value);
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleLookupFlight}
                    disabled={lookingUpFlight || !flNum.trim()}
                    className="pt-btn pt-btn-yellow"
                    style={{ height: 42, padding: '0 12px', fontSize: 11 }}
                  >
                    {lookingUpFlight ? <Loader2 size={14} className="pt-spin" /> : <Search size={14} />}
                    {lookingUpFlight ? '' : 'Check'}
                  </button>
                </div>

                {lookupFeedback && (
                  <div
                    style={{
                      fontSize: 11.5,
                      fontWeight: 700,
                      color: lookupFeedback.ok ? 'var(--text-primary)' : 'var(--accent-red)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    {lookupFeedback.ok && <CheckCircle2 size={13} color="var(--accent-lime)" strokeWidth={2.8} />}
                    <span>{lookupFeedback.text}</span>
                  </div>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="pt-label">Airline</label>
                  <input className="pt-input" value={flAirline} onChange={(e) => setFlAirline(e.target.value)} placeholder="e.g. Fiji Airways" />
                </div>
                <div>
                  <label className="pt-label">Traveler Label</label>
                  <input className="pt-input" value={flLabel} onChange={(e) => setFlLabel(e.target.value)} placeholder="e.g. Everyone" />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="pt-label">Origin Airport *</label>
                  <input
                    className="pt-input"
                    value={flOrigin}
                    onChange={(e) => setFlOrigin(e.target.value.toUpperCase())}
                    placeholder="SYD"
                    required
                  />
                </div>
                <div>
                  <label className="pt-label">Dest Airport *</label>
                  <input
                    className="pt-input"
                    value={flDest}
                    onChange={(e) => setFlDest(e.target.value.toUpperCase())}
                    placeholder="NAN"
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                <div>
                  <label className="pt-label">Dep Time</label>
                  <input className="pt-input" value={flDepTime} onChange={(e) => setFlDepTime(e.target.value)} placeholder="09:00" />
                </div>
                <div>
                  <label className="pt-label">Arr Time</label>
                  <input className="pt-input" value={flArrTime} onChange={(e) => setFlArrTime(e.target.value)} placeholder="15:00" />
                </div>
                <div>
                  <label className="pt-label">Arr Date</label>
                  <input type="date" className="pt-input" value={flArrDate} onChange={(e) => setFlArrDate(e.target.value)} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="pt-label">Dep Terminal</label>
                  <input className="pt-input" value={flTerminal} onChange={(e) => setFlTerminal(e.target.value)} placeholder="Optional" />
                </div>
                <div>
                  <label className="pt-label">Arr Terminal</label>
                  <input className="pt-input" value={flArrTerminal} onChange={(e) => setFlArrTerminal(e.target.value)} placeholder="Optional" />
                </div>
              </div>
            </div>
            <div className="pt-modal-footer">
              <button type="submit" className="pt-btn pt-btn-primary" style={{ width: '100%' }}>
                Save Flight
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Smart Add Accommodation Modal */}
      {showAddStay && (
        <div className="pt-modal-backdrop" onClick={() => setShowAddStay(false)} role="dialog" aria-modal="true">
          <form className="pt-modal" onClick={(e) => e.stopPropagation()} onSubmit={handleAddStay}>
            <div className="pt-modal-header" style={{ background: 'var(--accent-lime)', color: 'var(--text-on-accent)' }}>
              <h3 className="pt-heading" style={{ fontSize: 18, color: 'inherit' }}>Add Accommodation</h3>
              <button type="button" onClick={() => setShowAddStay(false)} className="pt-btn pt-btn-icon" style={{ background: '#fff', color: '#111' }}>
                <X size={18} />
              </button>
            </div>
            <div className="pt-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label className="pt-label">Stay Name *</label>
                <input
                  className="pt-input"
                  value={stName}
                  onChange={(e) => setStName(e.target.value)}
                  placeholder="e.g. Sheraton Fiji Resort, Airbnb..."
                  required
                />
              </div>

              <div>
                <label className="pt-label">Full Address *</label>
                <SmartAddressInput
                  value={stAddr}
                  onChange={(val) => {
                    setStAddr(val);
                    setStLat(undefined);
                    setStLng(undefined);
                  }}
                  onSelect={handlePickStayAddress}
                  biasLat={trip.destination.lat}
                  biasLng={trip.destination.lng}
                  biasCity={trip.destination.city}
                  biasCountry={trip.destination.country}
                  biasCountryCode={trip.destination.countryCode}
                  placeholder={`Search hotel or street in ${trip.destination.city}...`}
                  required
                  verified={stLat !== undefined && stLng !== undefined}
                  externalSearchQuery={stName}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="pt-label">Check-in Note</label>
                  <input className="pt-input" value={stCheckIn} onChange={(e) => setStCheckIn(e.target.value)} placeholder="Jul 4 · 15:00" />
                </div>
                <div>
                  <label className="pt-label">Door / Lock Code</label>
                  <input className="pt-input" value={stDoor} onChange={(e) => setStDoor(e.target.value)} placeholder="e.g. 4829#" />
                </div>
              </div>
              <div>
                <label className="pt-label">Wi-Fi Password</label>
                <input className="pt-input" value={stWifi} onChange={(e) => setStWifi(e.target.value)} placeholder="Optional" />
              </div>
              <div>
                <label className="pt-label">Booking Link</label>
                <input className="pt-input" value={stUrl} onChange={(e) => setStUrl(e.target.value)} placeholder="https://..." />
              </div>
            </div>
            <div className="pt-modal-footer">
              <button type="submit" disabled={savingStay} className="pt-btn pt-btn-primary" style={{ width: '100%' }}>
                {savingStay ? 'Saving & Pinning...' : 'Save Accommodation'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
