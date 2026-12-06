import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Receipt,
  Sparkles,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { TableZone } from '../types/restaurant';
import { formatCurrency, formatRelativeTime } from '../utils/formatters';

export function ReceptionDashboard() {
  const {
    state,
    seatGuests,
    setTableStatus,
    addWaitlistEntry,
    seatWaitlistEntry,
    cancelWaitlistEntry,
    openBillingModal,
    setActiveView,
  } = useDemo();

  const [zoneFilter, setZoneFilter] = useState<TableZone | 'All'>('All');
  const [seatingTableId, setSeatingTableId] = useState<string | null>(null);
  const [walkInName, setWalkInName] = useState('');
  const [walkInSize, setWalkInSize] = useState('2');

  // Waitlist form
  const [wlName, setWlName] = useState('');
  const [wlSize, setWlSize] = useState('2');
  const [wlPhone, setWlPhone] = useState('');
  const [wlZone, setWlZone] = useState<TableZone | 'Any'>('Any');
  const [wlNotes, setWlNotes] = useState('');
  const [assignTableByEntry, setAssignTableByEntry] = useState<Record<string, string>>({});

  const availableTables = state.tables.filter((t) => t.status === 'available');
  const occupiedTables = state.tables.filter((t) => t.status === 'occupied');
  const cleaningTables = state.tables.filter((t) => t.status === 'cleaning');
  const reservedTables = state.tables.filter((t) => t.status === 'reserved');
  const waitingParties = state.waitlist.filter((w) => w.status === 'waiting');

  const filteredTables = state.tables.filter(
    (t) => zoneFilter === 'All' || t.zone === zoneFilter
  );

  const handleConfirmSeat = (tableId: string) => {
    seatGuests(tableId, walkInName || 'Walk-in Guest', Math.max(1, Number(walkInSize) || 2));
    setSeatingTableId(null);
    setWalkInName('');
    setWalkInSize('2');
  };

  const handleAddWaitlist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wlName.trim()) return;
    addWaitlistEntry({
      guestName: wlName.trim(),
      partySize: Math.max(1, Number(wlSize) || 2),
      phone: wlPhone.trim() || '+91 98000 00000',
      requestedZone: wlZone,
      notes: wlNotes.trim() || undefined,
    });
    setWlName('');
    setWlSize('2');
    setWlPhone('');
    setWlNotes('');
  };

  return (
    <div className="space-y-6">
      {/* Top Status Counters */}
      <section className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Available Now', value: availableTables.length, tone: 'text-[#15803D]' },
          { label: 'Occupied', value: occupiedTables.length, tone: 'text-[#D8553B]' },
          { label: 'Reserved', value: reservedTables.length, tone: 'text-[#B45309]' },
          { label: 'Needs Cleaning', value: cleaningTables.length, tone: 'text-[#57534E]' },
          { label: 'Waitlist Queue', value: waitingParties.length, tone: 'text-[#1C1917]' },
        ].map((stat) => (
          <div key={stat.label} className="bg-white border border-[#E8E2D8] rounded-2xl p-4">
            <div className="text-xs text-[#78716C]">{stat.label}</div>
            <div className={`font-display text-2xl font-bold tabular-nums mt-1 ${stat.tone}`}>
              {stat.value}
            </div>
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Table Readiness & Checkout */}
        <div className="xl:col-span-7 bg-white border border-[#E8E2D8] rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-[#1C1917]">
                Front-Desk Floor Status
              </h2>
              <p className="text-xs text-[#78716C]">
                Seat walk-ins, clear tables after service, or settle guest bills
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#F4F0EA] rounded-xl">
              {(['All', 'Main Hall', 'Terrace Patio', 'Private Lounge'] as const).map((zone) => (
                <button
                  key={zone}
                  type="button"
                  onClick={() => setZoneFilter(zone)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                    zoneFilter === zone
                      ? 'bg-white text-[#1C1917] shadow-sm'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {zone}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredTables.map((tbl) => {
              const activeOrder = state.orders.find(
                (o) => o.tableId === tbl.id && o.status !== 'paid'
              );
              const isSeatingHere = seatingTableId === tbl.id;

              return (
                <div
                  key={tbl.id}
                  className="p-4 rounded-xl border border-[#E8E2D8] bg-[#FAF8F5]/60 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-[#1C1917]">
                        {tbl.number} · {tbl.zone}
                      </span>
                      <span
                        className={`text-xs font-semibold capitalize ${
                          tbl.status === 'available'
                            ? 'text-[#15803D]'
                            : tbl.status === 'occupied'
                            ? 'text-[#D8553B]'
                            : tbl.status === 'reserved'
                            ? 'text-[#B45309]'
                            : 'text-[#57534E]'
                        }`}
                      >
                        {tbl.status}
                      </span>
                    </div>

                    <div className="text-xs text-[#78716C] mt-1 tabular-nums">
                      Seats up to {tbl.capacity}
                      {tbl.guestName && ` · ${tbl.guestName}`}
                      {tbl.partySize && ` (${tbl.partySize} guests)`}
                      {tbl.reservationTime && ` · Reserved ${tbl.reservationTime}`}
                    </div>

                    {activeOrder && (
                      <div className="mt-2 text-xs text-[#1C1917] font-medium tabular-nums">
                        Open tab {activeOrder.orderNumber}: {formatCurrency(activeOrder.total)}
                      </div>
                    )}
                  </div>

                  {/* Inline Seat Walk-in Form */}
                  {isSeatingHere ? (
                    <div className="pt-2 border-t border-[#E8E2D8] space-y-2">
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={walkInName}
                          onChange={(e) => setWalkInName(e.target.value)}
                          placeholder="Guest name"
                          className="col-span-2 px-2.5 py-1.5 text-xs rounded-lg border border-[#E8E2D8] bg-white"
                        />
                        <input
                          type="number"
                          min={1}
                          max={tbl.capacity}
                          value={walkInSize}
                          onChange={(e) => setWalkInSize(e.target.value)}
                          className="px-2.5 py-1.5 text-xs font-mono rounded-lg border border-[#E8E2D8] bg-white"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleConfirmSeat(tbl.id)}
                          className="flex-1 py-1.5 rounded-lg bg-[#EA6A50] text-white text-xs font-semibold hover:bg-[#D8553B] cursor-pointer"
                        >
                          Confirm Seating
                        </button>
                        <button
                          type="button"
                          onClick={() => setSeatingTableId(null)}
                          className="px-2.5 py-1.5 rounded-lg border border-[#E8E2D8] bg-white text-xs text-[#57534E] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="pt-2 border-t border-[#E8E2D8] flex flex-wrap items-center gap-2">
                      {tbl.status === 'available' && (
                        <button
                          type="button"
                          onClick={() => {
                            setSeatingTableId(tbl.id);
                            setWalkInSize(String(Math.min(2, tbl.capacity)));
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#EA6A50] hover:bg-[#D8553B] text-white text-xs font-semibold cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          Seat Guest
                        </button>
                      )}
                      {tbl.status === 'reserved' && (
                        <button
                          type="button"
                          onClick={() =>
                            seatGuests(
                              tbl.id,
                              tbl.guestName || 'Reserved Guest',
                              tbl.partySize || tbl.capacity
                            )
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#EA6A50] hover:bg-[#D8553B] text-white text-xs font-semibold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Check In Party
                        </button>
                      )}
                      {tbl.status === 'cleaning' && (
                        <button
                          type="button"
                          onClick={() => setTableStatus(tbl.id, 'available')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          Mark Clean & Ready
                        </button>
                      )}
                      {tbl.status === 'occupied' && activeOrder && (
                        <button
                          type="button"
                          onClick={() => openBillingModal(activeOrder.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1C1917] hover:bg-[#332E2A] text-white text-xs font-semibold cursor-pointer"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          Checkout & Pay
                        </button>
                      )}
                      {tbl.status === 'occupied' && !activeOrder && (
                        <button
                          type="button"
                          onClick={() => setActiveView('waiter')}
                          className="px-3 py-1.5 rounded-lg border border-[#E8E2D8] bg-white hover:border-[#EA6A50] text-xs font-medium text-[#1C1917] cursor-pointer"
                        >
                          Take Order
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Walk-in Waitlist & Quick Add */}
        <div className="xl:col-span-5 space-y-5">
          <form
            onSubmit={handleAddWaitlist}
            className="bg-white border border-[#E8E2D8] rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#EA6A50]" />
              <h2 className="font-display text-base font-bold text-[#1C1917]">
                Add Party to Waitlist
              </h2>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="col-span-2">
                <label className="block text-[11px] font-medium text-[#57534E] mb-1">
                  Guest Name
                </label>
                <input
                  type="text"
                  required
                  value={wlName}
                  onChange={(e) => setWlName(e.target.value)}
                  placeholder="e.g., Meera Sharma"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#E8E2D8] bg-[#FAF8F5] focus:bg-white focus:outline-none focus:border-[#EA6A50]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#57534E] mb-1">
                  Party Size
                </label>
                <input
                  type="number"
                  min={1}
                  max={16}
                  value={wlSize}
                  onChange={(e) => setWlSize(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-[#E8E2D8] bg-[#FAF8F5] focus:bg-white focus:outline-none focus:border-[#EA6A50]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-[#57534E] mb-1">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={wlPhone}
                  onChange={(e) => setWlPhone(e.target.value)}
                  placeholder="+91 98..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#E8E2D8] bg-[#FAF8F5] focus:bg-white focus:outline-none focus:border-[#EA6A50]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#57534E] mb-1">
                  Preferred Zone
                </label>
                <select
                  value={wlZone}
                  onChange={(e) => setWlZone(e.target.value as TableZone | 'Any')}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#E8E2D8] bg-[#FAF8F5] focus:bg-white focus:outline-none focus:border-[#EA6A50]"
                >
                  <option value="Any">Any Zone</option>
                  <option value="Main Hall">Main Hall</option>
                  <option value="Terrace Patio">Terrace Patio</option>
                  <option value="Private Lounge">Private Lounge</option>
                </select>
              </div>
            </div>

            <div>
              <input
                type="text"
                value={wlNotes}
                onChange={(e) => setWlNotes(e.target.value)}
                placeholder="Optional host notes (high chair, occasion...)"
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#E8E2D8] bg-[#FAF8F5] focus:bg-white focus:outline-none focus:border-[#EA6A50]"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#EA6A50] hover:bg-[#D8553B] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Add to Host Waitlist
            </button>
          </form>

          {/* Active Waitlist Queue */}
          <div className="bg-white border border-[#E8E2D8] rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#EA6A50]" />
                <h2 className="font-display text-base font-bold text-[#1C1917]">
                  Waiting Queue ({waitingParties.length})
                </h2>
              </div>
            </div>

            {waitingParties.length === 0 ? (
              <p className="text-xs text-[#78716C] py-6 text-center">
                No guests waiting. Walk-ins can be seated directly.
              </p>
            ) : (
              <div className="space-y-3">
                {waitingParties.map((entry) => {
                  const chosenTable =
                    assignTableByEntry[entry.id] || availableTables[0]?.id || '';

                  return (
                    <div
                      key={entry.id}
                      className="p-3.5 rounded-xl border border-[#E8E2D8] bg-[#FAF8F5]/60 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold text-[#1C1917]">
                            {entry.guestName} · {entry.partySize} guests
                          </div>
                          <div className="text-[11px] text-[#78716C]">
                            {entry.requestedZone} · {entry.phone} · Waiting{' '}
                            {formatRelativeTime(entry.arrivedAt)}
                          </div>
                          {entry.notes && (
                            <div className="text-[11px] text-[#57534E] mt-1">
                              Note: {entry.notes}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => cancelWaitlistEntry(entry.id)}
                          className="text-[#78716C] hover:text-[#DC2626] p-1 cursor-pointer"
                          title="Cancel waitlist entry"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      </div>

                      {availableTables.length > 0 ? (
                        <div className="flex items-center gap-2">
                          <select
                            value={chosenTable}
                            onChange={(e) =>
                              setAssignTableByEntry((prev) => ({
                                ...prev,
                                [entry.id]: e.target.value,
                              }))
                            }
                            className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-[#E8E2D8] bg-white"
                          >
                            {availableTables.map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.number} ({t.zone}, {t.capacity}p)
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => seatWaitlistEntry(entry.id, chosenTable)}
                            className="px-3 py-1.5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                          >
                            Seat Now
                          </button>
                        </div>
                      ) : (
                        <div className="text-[11px] text-[#B45309]">
                          No open tables right now — settle or clear a table to seat.
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
