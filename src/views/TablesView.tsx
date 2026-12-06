import React, { useState } from 'react';
import { Plus, QrCode, Receipt, Trash2, Users } from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { TableStatus, TableZone } from '../types/restaurant';
import { formatCurrency } from '../utils/formatters';

const ZONES: TableZone[] = ['Main Hall', 'Terrace Patio', 'Private Lounge'];

export function TablesView() {
  const {
    state,
    addTable,
    deleteTable,
    setTableStatus,
    seatGuests,
    openBillingModal,
    setActiveView,
  } = useDemo();

  const [showAddForm, setShowAddForm] = useState(false);
  const [tableNumber, setTableNumber] = useState('');
  const [capacity, setCapacity] = useState('4');
  const [zone, setZone] = useState<TableZone>('Main Hall');

  const handleAddTable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tableNumber.trim()) return;
    addTable({
      number: tableNumber.trim().toUpperCase(),
      capacity: Math.max(1, Number(capacity) || 4),
      zone,
      status: 'available',
    });
    setTableNumber('');
    setCapacity('4');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="bg-white border border-[#E8E2D8] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-xs text-[#57534E]">
          <span>
            <strong className="text-[#15803D] font-mono tabular-nums">
              {state.tables.filter((t) => t.status === 'available').length}
            </strong>{' '}
            Available
          </span>
          <span>
            <strong className="text-[#D8553B] font-mono tabular-nums">
              {state.tables.filter((t) => t.status === 'occupied').length}
            </strong>{' '}
            Occupied
          </span>
          <span>
            <strong className="text-[#B45309] font-mono tabular-nums">
              {state.tables.filter((t) => t.status === 'reserved').length}
            </strong>{' '}
            Reserved
          </span>
          <span>
            <strong className="text-[#57534E] font-mono tabular-nums">
              {state.tables.filter((t) => t.status === 'cleaning').length}
            </strong>{' '}
            Needs Cleaning
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EA6A50] hover:bg-[#D8553B] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Dining Table
        </button>
      </div>

      {/* Add Table Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddTable}
          className="bg-white border border-[#E8E2D8] rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
        >
          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-[#57534E] mb-1">Table Label</label>
            <input
              type="text"
              required
              value={tableNumber}
              onChange={(e) => setTableNumber(e.target.value)}
              placeholder="e.g., T-06 or P-04"
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#E8E2D8] bg-[#FAF8F5]"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-[#57534E] mb-1">Seats Capacity</label>
            <input
              type="number"
              min={1}
              max={16}
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-[#E8E2D8] bg-[#FAF8F5]"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-[#57534E] mb-1">Floor Zone</label>
            <select
              value={zone}
              onChange={(e) => setZone(e.target.value as TableZone)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#E8E2D8] bg-[#FAF8F5]"
            >
              {ZONES.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-3 flex gap-2">
            <button
              type="submit"
              className="flex-1 py-2 rounded-xl bg-[#EA6A50] text-white text-xs font-semibold hover:bg-[#D8553B] cursor-pointer"
            >
              Create Table
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3 py-2 rounded-xl border border-[#E8E2D8] text-xs text-[#57534E] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Tables Grouped by Zone */}
      {ZONES.map((zoneName) => {
        const zoneTables = state.tables.filter((t) => t.zone === zoneName);
        if (zoneTables.length === 0) return null;

        return (
          <section key={zoneName} className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#1C1917]">{zoneName}</h2>
              <span className="text-xs text-[#78716C] tabular-nums">
                {zoneTables.length} tables ·{' '}
                {zoneTables.reduce((sum, t) => sum + t.capacity, 0)} total covers
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {zoneTables.map((tbl) => {
                const activeOrder = state.orders.find(
                  (o) => o.tableId === tbl.id && o.status !== 'paid'
                );

                return (
                  <div
                    key={tbl.id}
                    className="bg-white border border-[#E8E2D8] rounded-2xl p-4 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-display text-lg font-bold text-[#1C1917]">
                          {tbl.number}
                        </span>
                        <select
                          value={tbl.status}
                          onChange={(e) => setTableStatus(tbl.id, e.target.value as TableStatus)}
                          aria-label={`Status for table ${tbl.number}`}
                          className={`text-xs font-semibold px-2.5 py-1 rounded-lg border border-[#E8E2D8] cursor-pointer ${
                            tbl.status === 'available'
                              ? 'bg-[#ECFDF5] text-[#15803D]'
                              : tbl.status === 'occupied'
                              ? 'bg-[#FFF3F0] text-[#D8553B]'
                              : tbl.status === 'reserved'
                              ? 'bg-[#FFFBEB] text-[#B45309]'
                              : 'bg-[#F4F0EA] text-[#57534E]'
                          }`}
                        >
                          <option value="available">Available</option>
                          <option value="occupied">Occupied</option>
                          <option value="reserved">Reserved</option>
                          <option value="cleaning">Cleaning</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-[#78716C] tabular-nums">
                        <Users className="w-3.5 h-3.5" />
                        <span>Capacity: {tbl.capacity} guests</span>
                      </div>

                      {tbl.guestName ? (
                        <div className="p-2.5 rounded-xl bg-[#FAF8F5] border border-[#E8E2D8] text-xs">
                          <div className="font-semibold text-[#1C1917]">{tbl.guestName}</div>
                          <div className="text-[11px] text-[#78716C] tabular-nums">
                            {tbl.partySize ? `${tbl.partySize} guests` : ''}
                            {tbl.reservationTime ? ` · Reserved ${tbl.reservationTime}` : ''}
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-[#78716C] py-2">
                          {tbl.status === 'cleaning'
                            ? 'Awaiting table reset & sanitize'
                            : 'Ready for walk-in or QR self-service'}
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-[#F4F0EA] flex items-center justify-between gap-2">
                      {activeOrder ? (
                        <button
                          type="button"
                          onClick={() => openBillingModal(activeOrder.id)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#EA6A50] hover:bg-[#D8553B] text-white text-xs font-semibold cursor-pointer"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          Bill {formatCurrency(activeOrder.total)}
                        </button>
                      ) : tbl.status === 'available' ? (
                        <button
                          type="button"
                          onClick={() => seatGuests(tbl.id, 'Walk-in Party', Math.min(2, tbl.capacity))}
                          className="flex-1 py-2 px-3 rounded-xl bg-[#1C1917] hover:bg-[#332E2A] text-white text-xs font-semibold cursor-pointer"
                        >
                          Quick Seat
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setActiveView('waiter')}
                          className="flex-1 py-2 px-3 rounded-xl border border-[#E8E2D8] hover:border-[#EA6A50] text-xs font-semibold text-[#1C1917] cursor-pointer"
                        >
                          Take Order
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setActiveView('qr-menu')}
                        title="Open QR Menu for tables"
                        className="p-2 rounded-xl border border-[#E8E2D8] text-[#57534E] hover:text-[#EA6A50] hover:border-[#EA6A50] cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                      </button>

                      {!activeOrder && (
                        <button
                          type="button"
                          onClick={() => deleteTable(tbl.id)}
                          title="Remove table"
                          className="p-2 rounded-xl border border-[#E8E2D8] text-[#78716C] hover:text-[#DC2626] hover:border-[#DC2626] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
