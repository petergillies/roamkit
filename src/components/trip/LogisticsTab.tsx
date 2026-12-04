'use client';

import React, { useState } from 'react';
import {
  CheckSquare,
  ExternalLink,
  Hotel,
  MapPin,
  Plane,
  Plus,
  Square,
  Trash2,
  Wifi,
  X,
} from 'lucide-react';
import { ChecklistItem, FlightInfo, InfoCard, PublicTrip, StayInfo } from '@/lib/types';
import { buildMapLinks, buildTaxiCard, getFlightTrackerUrl } from '@/lib/countryMeta';

interface LogisticsTabProps {
  trip: PublicTrip;
  onOpenCard: (card: InfoCard) => void;
  onUpdateTrip: (patch: Partial<PublicTrip>) => Promise<void>;
}

export default function LogisticsTab({ trip, onOpenCard, onUpdateTrip }: LogisticsTabProps) {
  const [newCheckText, setNewCheckText] = useState('');
  const [showAddFlight, setShowAddFlight] = useState(false);
  const [showAddStay, setShowAddStay] = useState(false);

  // Flight form
  const [flNum, setFlNum] = useState('');
  const [flAirline, setFlAirline] = useState('');
  const [flLabel, setFlLabel] = useState('');
  const [flOrigin, setFlOrigin] = useState('');
  const [flDest, setFlDest] = useState('');
  const [flDate, setFlDate] = useState(trip.startDate);
  const [flDepTime, setFlDepTime] = useState('09:00');
  const [flArrTime, setFlArrTime] = useState('18:00');

  // Stay form
  const [stName, setStName] = useState('');
  const [stAddr, setStAddr] = useState('');
  const [stCheckIn, setStCheckIn] = useState('');
  const [stDoor, setStDoor] = useState('');
  const [stWifi, setStWifi] = useState('');
  const [stUrl, setStUrl] = useState('');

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

  const handleAddFlight = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!flNum.trim() || !flOrigin.trim() || !flDest.trim()) return;
    const flight: FlightInfo = {
      id: `fl-${Date.now().toString(36)}`,
      travelerLabel: flLabel.trim() || 'Group',
      airline: flAirline.trim() || 'Airline',
      flightNumber: flNum.trim().toUpperCase(),
      originCode: flOrigin.trim().toUpperCase().slice(0, 4),
      originCity: flOrigin.trim().toUpperCase(),
      destCode: flDest.trim().toUpperCase().slice(0, 4),
      destCity: flDest.trim().toUpperCase(),
      depDate: flDate,
      depTime: flDepTime,
      arrDate: flDate,
      arrTime: flArrTime,
      status: 'Scheduled',
    };
    await onUpdateTrip({ flights: [...trip.flights, flight] });
    setFlNum('');
    setFlAirline('');
    setFlOrigin('');
    setFlDest('');
    setShowAddFlight(false);
  };

  const handleAddStay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stName.trim() || !stAddr.trim()) return;
    const stay: StayInfo = {
      id: `stay-${Date.now().toString(36)}`,
      name: stName.trim(),
      address: stAddr.trim(),
      checkIn: stCheckIn.trim() || undefined,
      doorCode: stDoor.trim() || undefined,
      wifiPassword: stWifi.trim() || undefined,
      bookingUrl: stUrl.trim() || undefined,
      lat: trip.destination.lat,
      lng: trip.destination.lng,
    };
    await onUpdateTrip({ stays: [...trip.stays, stay] });
    setStName('');
    setStAddr('');
    setStCheckIn('');
    setStDoor('');
    setStWifi('');
    setStUrl('');
    setShowAddStay(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Stays Section */}
      <section>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <h3 className="pt-section-label" style={{ margin: 0 }}>
            Your Base ({trip.stays.length})
          </h3>
          <button type="button" onClick={() => setShowAddStay(true)} className="pt-btn" style={{ padding: '6px 10px', fontSize: 10 }}>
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
                    <div>
                      <h4 className="pt-heading" style={{ fontSize: 20 }}>
                        {stay.name}
                      </h4>
                      {stay.checkIn && (
                        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginTop: 3 }}>
                          In: {stay.checkIn} {stay.checkOut ? `• Out: ${stay.checkOut}` : ''}
                        </div>
                      )}
                    </div>
                    <div
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: 12,
                        background: 'var(--accent-blue)',
                        color: 'var(--text-on-accent)',
                        border: '2px solid #111111',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Hotel size={20} strokeWidth={2.8} />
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
          <button type="button" onClick={() => setShowAddFlight(true)} className="pt-btn" style={{ padding: '6px 10px', fontSize: 10 }}>
            <Plus size={13} strokeWidth={3} /> Add Flight
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {trip.flights.length > 0 ? (
            trip.flights.map((f) => (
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
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 900 }}>
                      {f.airline} {f.flightNumber}
                    </div>
                    <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                      {f.travelerLabel}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <a
                      href={getFlightTrackerUrl(f.flightNumber)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="pt-btn pt-btn-pink"
                      style={{ padding: '6px 10px', fontSize: 10 }}
                    >
                      Track <ExternalLink size={11} />
                    </a>
                    <button
                      type="button"
                      onClick={() => onUpdateTrip({ flights: trip.flights.filter((x) => x.id !== f.id) })}
                      className="pt-btn pt-btn-icon"
                      style={{ width: 32, height: 32, color: 'var(--text-muted)' }}
                      aria-label="Remove flight"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 14 }}>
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
                      <div style={{ fontSize: 9, fontWeight: 800, opacity: 0.7 }}>{f.originCity} • {f.depDate}</div>
                      <div style={{ fontSize: 22, fontWeight: 900, marginTop: 2 }}>{f.depTime}</div>
                      {f.terminal && <div style={{ fontSize: 10, fontWeight: 800, marginTop: 2 }}>Terminal {f.terminal}</div>}
                    </div>
                    <div className="pt-card accent-blue" style={{ padding: 10 }}>
                      <div style={{ fontSize: 9, fontWeight: 800, opacity: 0.7 }}>{f.destCity} • {f.arrDate}</div>
                      <div style={{ fontSize: 22, fontWeight: 900, marginTop: 2 }}>{f.arrTime}</div>
                      {f.arrTerminal && <div style={{ fontSize: 10, fontWeight: 800, marginTop: 2 }}>Terminal {f.arrTerminal}</div>}
                    </div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="pt-card" style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
              No flights added yet. Add flight numbers for one-tap live tracking.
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

      {/* Add Flight Modal */}
      {showAddFlight && (
        <div className="pt-modal-backdrop" onClick={() => setShowAddFlight(false)} role="dialog" aria-modal="true">
          <form className="pt-modal" onClick={(e) => e.stopPropagation()} onSubmit={handleAddFlight}>
            <div className="pt-modal-header" style={{ background: 'var(--accent-blue)', color: 'var(--text-on-accent)' }}>
              <h3 className="pt-heading" style={{ fontSize: 18, color: 'inherit' }}>Add Flight</h3>
              <button type="button" onClick={() => setShowAddFlight(false)} className="pt-btn pt-btn-icon" style={{ background: '#fff', color: '#111' }}>
                <X size={18} />
              </button>
            </div>
            <div className="pt-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="pt-label">Flight Number *</label>
                  <input className="pt-input" value={flNum} onChange={(e) => setFlNum(e.target.value)} placeholder="e.g. JQ53" required />
                </div>
                <div>
                  <label className="pt-label">Airline</label>
                  <input className="pt-input" value={flAirline} onChange={(e) => setFlAirline(e.target.value)} placeholder="e.g. Jetstar" />
                </div>
              </div>
              <div>
                <label className="pt-label">Passenger / Crew Label</label>
                <input className="pt-input" value={flLabel} onChange={(e) => setFlLabel(e.target.value)} placeholder="e.g. Brisbane Crew" />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="pt-label">Origin Airport *</label>
                  <input className="pt-input" value={flOrigin} onChange={(e) => setFlOrigin(e.target.value)} placeholder="BNE" required />
                </div>
                <div>
                  <label className="pt-label">Dest Airport *</label>
                  <input className="pt-input" value={flDest} onChange={(e) => setFlDest(e.target.value)} placeholder="ICN" required />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                <div>
                  <label className="pt-label">Date</label>
                  <input type="date" className="pt-input" value={flDate} onChange={(e) => setFlDate(e.target.value)} />
                </div>
                <div>
                  <label className="pt-label">Dep</label>
                  <input className="pt-input" value={flDepTime} onChange={(e) => setFlDepTime(e.target.value)} />
                </div>
                <div>
                  <label className="pt-label">Arr</label>
                  <input className="pt-input" value={flArrTime} onChange={(e) => setFlArrTime(e.target.value)} />
                </div>
              </div>
            </div>
            <div className="pt-modal-footer">
              <button type="submit" className="pt-btn pt-btn-primary" style={{ width: '100%' }}>Save Flight</button>
            </div>
          </form>
        </div>
      )}

      {/* Add Stay Modal */}
      {showAddStay && (
        <div className="pt-modal-backdrop" onClick={() => setShowAddStay(false)} role="dialog" aria-modal="true">
          <form className="pt-modal" onClick={(e) => e.stopPropagation()} onSubmit={handleAddStay}>
            <div className="pt-modal-header" style={{ background: 'var(--accent-lime)', color: 'var(--text-on-accent)' }}>
              <h3 className="pt-heading" style={{ fontSize: 18, color: 'inherit' }}>Add Accommodation</h3>
              <button type="button" onClick={() => setShowAddStay(false)} className="pt-btn pt-btn-icon" style={{ background: '#fff', color: '#111' }}>
                <X size={18} />
              </button>
            </div>
            <div className="pt-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <label className="pt-label">Stay Name *</label>
                <input className="pt-input" value={stName} onChange={(e) => setStName(e.target.value)} placeholder="Hotel / Airbnb name" required />
              </div>
              <div>
                <label className="pt-label">Full Address *</label>
                <input className="pt-input" value={stAddr} onChange={(e) => setStAddr(e.target.value)} placeholder="Street address" required />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="pt-label">Check-in Note</label>
                  <input className="pt-input" value={stCheckIn} onChange={(e) => setStCheckIn(e.target.value)} placeholder="Jul 4 • 15:00" />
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
                <input className="pt-input" value={stUrl} onChange={(e) => setStUrl(e.target.value)} placeholder="https://airbnb.com/..." />
              </div>
            </div>
            <div className="pt-modal-footer">
              <button type="submit" className="pt-btn pt-btn-primary" style={{ width: '100%' }}>Save Accommodation</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
