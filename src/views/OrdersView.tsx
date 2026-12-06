import React, { useMemo, useState } from 'react';
import { Download, Plus, Receipt, Search } from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { OrderSource, OrderStatus } from '../types/restaurant';
import {
  exportOrdersCsv,
  formatCurrency,
  formatRelativeTime,
  formatTime,
  getNextOrderStatus,
  getOrderStatusLabel,
} from '../utils/formatters';

export function OrdersView() {
  const { state, updateOrderStatus, openBillingModal, setActiveView } = useDemo();
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [sourceFilter, setSourceFilter] = useState<OrderSource | 'all'>('all');
  const [search, setSearch] = useState('');

  const filteredOrders = useMemo(() => {
    return state.orders.filter((ord) => {
      if (statusFilter !== 'all' && ord.status !== statusFilter) return false;
      if (sourceFilter !== 'all' && ord.source !== sourceFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const matches =
          ord.orderNumber.toLowerCase().includes(q) ||
          ord.tableNumber.toLowerCase().includes(q) ||
          ord.guestName.toLowerCase().includes(q) ||
          ord.waiterName.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [state.orders, statusFilter, sourceFilter, search]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: state.orders.length };
    state.orders.forEach((o) => {
      map[o.status] = (map[o.status] || 0) + 1;
    });
    return map;
  }, [state.orders]);

  return (
    <div className="space-y-5">
      {/* Filter Toolbar */}
      <div className="bg-white border border-[#E8E2D8] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {(['all', 'pending', 'preparing', 'ready', 'served', 'paid'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize whitespace-nowrap cursor-pointer transition-colors ${
                statusFilter === st
                  ? 'bg-[#EA6A50] text-white'
                  : 'bg-[#F4F0EA] text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {st} ({counts[st] || 0})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Order #, table, guest..."
              className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-[#E8E2D8] bg-[#FAF8F5] focus:bg-white focus:outline-none focus:border-[#EA6A50]"
            />
          </div>

          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as OrderSource | 'all')}
            className="px-3 py-2 text-xs rounded-xl border border-[#E8E2D8] bg-[#FAF8F5] focus:outline-none focus:border-[#EA6A50]"
          >
            <option value="all">All Sources</option>
            <option value="waiter">Waiter POS</option>
            <option value="qr">QR Table Menu</option>
            <option value="reception">Reception</option>
          </select>

          <button
            type="button"
            onClick={() => exportOrdersCsv(filteredOrders)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E8E2D8] bg-white hover:border-[#EA6A50] text-xs font-medium text-[#1C1917] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Orders Grid / Cards */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white border border-[#E8E2D8] rounded-2xl p-12 text-center space-y-3">
          <div className="text-base font-semibold text-[#1C1917]">No matching orders</div>
          <p className="text-xs text-[#78716C]">
            Adjust your filters or place a new table order in the Waiter Station.
          </p>
          <button
            type="button"
            onClick={() => setActiveView('waiter')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EA6A50] text-white text-xs font-semibold hover:bg-[#D8553B] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create Order
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredOrders.map((ord) => {
            const next = getNextOrderStatus(ord.status);
            const statusColor =
              ord.status === 'paid'
                ? 'text-[#15803D] bg-[#ECFDF5]'
                : ord.status === 'ready'
                ? 'text-[#3D6B7D] bg-[#F0F7FA]'
                : ord.status === 'preparing'
                ? 'text-[#B45309] bg-[#FFFBEB]'
                : ord.status === 'pending'
                ? 'text-[#D8553B] bg-[#FFF3F0]'
                : 'text-[#1C1917] bg-[#F4F0EA]';

            return (
              <div
                key={ord.id}
                className="bg-white border border-[#E8E2D8] rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#F4F0EA]">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-[#1C1917]">
                          {ord.orderNumber}
                        </span>
                        <span className="text-xs text-[#78716C]">
                          · Table {ord.tableNumber} · {ord.source.toUpperCase()}
                        </span>
                      </div>
                      <div className="text-xs text-[#57534E] mt-0.5">
                        {ord.guestName} · Waiter: {ord.waiterName} · {formatTime(ord.createdAt)} ({formatRelativeTime(ord.createdAt)})
                      </div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold shrink-0 ${statusColor}`}>
                      {getOrderStatusLabel(ord.status)}
                    </span>
                  </div>

                  {/* Items breakdown */}
                  <div className="py-3 space-y-1.5">
                    {ord.items.map((item) => (
                      <div key={item.id} className="flex items-start justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <span className="font-medium text-[#1C1917]">
                            {item.quantity}× {item.name}
                          </span>
                          {item.notes && (
                            <span className="text-[11px] text-[#78716C] block">
                              Note: {item.notes}
                            </span>
                          )}
                        </div>
                        <span className="font-mono tabular-nums text-[#57534E] shrink-0">
                          {formatCurrency(item.price * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Footer summary & actions */}
                <div className="pt-3 border-t border-[#E8E2D8] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] text-[#78716C] tabular-nums">
                      Sub {formatCurrency(ord.subtotal)} + Tax/Svc{' '}
                      {formatCurrency(ord.tax + ord.serviceCharge)}
                      {ord.discount > 0 ? ` − Disc ${formatCurrency(ord.discount)}` : ''}
                    </div>
                    <div className="font-display text-base font-bold text-[#1C1917] tabular-nums">
                      Total {formatCurrency(ord.total)}
                      {ord.paymentMethod && (
                        <span className="text-xs font-normal text-[#15803D] ml-2">
                          (Paid via {ord.paymentMethod.toUpperCase()})
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {next && (
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(ord.id, next)}
                        className="px-3 py-2 rounded-xl border border-[#E8E2D8] bg-white hover:border-[#EA6A50] text-xs font-semibold text-[#1C1917] cursor-pointer transition-colors"
                      >
                        Advance to {getOrderStatusLabel(next)}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openBillingModal(ord.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                        ord.status === 'paid'
                          ? 'bg-[#F4F0EA] text-[#1C1917] hover:bg-[#E8E2D8]'
                          : 'bg-[#EA6A50] text-white hover:bg-[#D8553B]'
                      }`}
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      {ord.status === 'paid' ? 'View Receipt' : 'Collect & Receipt'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
