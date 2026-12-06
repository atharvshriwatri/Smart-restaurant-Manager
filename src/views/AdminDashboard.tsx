import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChefHat,
  Clock,
  CreditCard,
  IndianRupee,
  PackagePlus,
  Receipt,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { PaymentDonutChart, RevenueBarChart, RevenueBarPoint } from '../components/Charts';
import { useDemo } from '../context/DemoContext';
import {
  formatCurrency,
  formatRelativeTime,
  getNextOrderStatus,
  getOrderStatusLabel,
} from '../utils/formatters';

export function AdminDashboard() {
  const {
    state,
    setActiveView,
    openBillingModal,
    updateOrderStatus,
    adjustStock,
    cycleStaffShift,
  } = useDemo();

  const [barMetric, setBarMetric] = useState<'revenue' | 'orders'>('revenue');
  const [donutScope, setDonutScope] = useState<'today' | 'week'>('today');

  const todayPaidOrders = useMemo(
    () => state.orders.filter((o) => o.status === 'paid'),
    [state.orders]
  );

  const activeOrders = useMemo(
    () => state.orders.filter((o) => o.status !== 'paid'),
    [state.orders]
  );

  const todayRevenue = useMemo(
    () => todayPaidOrders.reduce((sum, o) => sum + o.total, 0),
    [todayPaidOrders]
  );

  const pendingBillTotal = useMemo(
    () => activeOrders.reduce((sum, o) => sum + o.total, 0),
    [activeOrders]
  );

  const occupiedTables = state.tables.filter((t) => t.status === 'occupied').length;
  const occupancyPct =
    state.tables.length > 0 ? Math.round((occupiedTables / state.tables.length) * 100) : 0;

  const avgTicket =
    todayPaidOrders.length > 0 ? Math.round(todayRevenue / todayPaidOrders.length) : 0;

  const weeklyBarData: RevenueBarPoint[] = useMemo(() => {
    const history = state.historicalDays.map((d) => ({
      label: d.day,
      subLabel: d.dateLabel,
      revenue: d.revenue,
      orders: d.orders,
      highlight: false,
    }));
    history.push({
      label: 'Today',
      subLabel: 'Live',
      revenue: todayRevenue,
      orders: todayPaidOrders.length,
      highlight: true,
    });
    return history;
  }, [state.historicalDays, todayRevenue, todayPaidOrders.length]);

  const paymentSegments = useMemo(() => {
    const todayUpi = todayPaidOrders
      .filter((o) => o.paymentMethod === 'upi')
      .reduce((acc, o) => ({ sum: acc.sum + o.total, count: acc.count + 1 }), {
        sum: 0,
        count: 0,
      });
    const todayCash = todayPaidOrders
      .filter((o) => o.paymentMethod === 'cash')
      .reduce((acc, o) => ({ sum: acc.sum + o.total, count: acc.count + 1 }), {
        sum: 0,
        count: 0,
      });
    const todayCard = todayPaidOrders
      .filter((o) => o.paymentMethod === 'card')
      .reduce((acc, o) => ({ sum: acc.sum + o.total, count: acc.count + 1 }), {
        sum: 0,
        count: 0,
      });

    if (donutScope === 'today') {
      return [
        { key: 'upi', label: 'UPI / QR', amount: todayUpi.sum, count: todayUpi.count, color: '#EA6A50' },
        { key: 'cash', label: 'Cash', amount: todayCash.sum, count: todayCash.count, color: '#E09F3E' },
        { key: 'card', label: 'Card POS', amount: todayCard.sum, count: todayCard.count, color: '#475569' },
      ];
    }

    const histUpi = state.historicalDays.reduce((s, d) => s + d.upiTotal, 0);
    const histCash = state.historicalDays.reduce((s, d) => s + d.cashTotal, 0);
    const histCard = state.historicalDays.reduce((s, d) => s + d.cardTotal, 0);

    return [
      {
        key: 'upi',
        label: 'UPI / QR',
        amount: histUpi + todayUpi.sum,
        count: 58 + todayUpi.count,
        color: '#EA6A50',
      },
      {
        key: 'cash',
        label: 'Cash',
        amount: histCash + todayCash.sum,
        count: 39 + todayCash.count,
        color: '#E09F3E',
      },
      {
        key: 'card',
        label: 'Card POS',
        amount: histCard + todayCard.sum,
        count: 19 + todayCard.count,
        color: '#475569',
      },
    ];
  }, [todayPaidOrders, donutScope, state.historicalDays]);

  const topCategories = useMemo(() => {
    const map = new Map<string, { name: string; revenue: number; units: number; color: string }>();
    state.categories.forEach((c) => {
      map.set(c.id, { name: c.name, revenue: 0, units: 0, color: c.accentHex });
    });

    state.orders.forEach((ord) => {
      ord.items.forEach((item) => {
        const entry = map.get(item.categoryId);
        if (entry) {
          entry.revenue += item.price * item.quantity;
          entry.units += item.quantity;
        }
      });
    });

    const list = Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
    const maxRev = Math.max(...list.map((c) => c.revenue), 1);
    return list.map((c) => ({ ...c, pct: Math.round((c.revenue / maxRev) * 100) }));
  }, [state.categories, state.orders]);

  const lowStockItems = useMemo(
    () =>
      state.menuItems
        .filter((m) => m.stock <= m.lowStockThreshold || !m.available)
        .slice(0, 5),
    [state.menuItems]
  );

  const recentOrders = state.orders.slice(0, 6);
  const staffOnDuty = state.staff.filter((s) => s.shiftStatus !== 'off-shift');

  return (
    <div className="space-y-6">
      {/* Row 1: 4 Statistics Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E8E2D8] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#78716C]">Today&apos;s Settled Revenue</span>
            <div className="w-8 h-8 rounded-xl bg-[#FFF3F0] text-[#EA6A50] flex items-center justify-center">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>
          <div className="font-display text-2xl font-bold text-[#1C1917] tabular-nums">
            {formatCurrency(todayRevenue)}
          </div>
          <div className="mt-1.5 text-xs text-[#78716C] tabular-nums">
            {todayPaidOrders.length} paid · {formatCurrency(pendingBillTotal)} open tabs
          </div>
        </div>

        <div className="bg-white border border-[#E8E2D8] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#78716C]">Active Kitchen & Table Orders</span>
            <div className="w-8 h-8 rounded-xl bg-[#FAF8F5] text-[#D8553B] flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="font-display text-2xl font-bold text-[#1C1917] tabular-nums">
            {activeOrders.length}
          </div>
          <div className="mt-1.5 text-xs text-[#78716C] tabular-nums">
            {activeOrders.filter((o) => o.status === 'pending' || o.status === 'preparing').length} in kitchen ·{' '}
            {activeOrders.filter((o) => o.status === 'ready' || o.status === 'served').length} ready/served
          </div>
        </div>

        <div className="bg-white border border-[#E8E2D8] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#78716C]">Floor Occupancy</span>
            <div className="w-8 h-8 rounded-xl bg-[#FAF8F5] text-[#4F772D] flex items-center justify-center">
              <UtensilsCrossed className="w-4 h-4" />
            </div>
          </div>
          <div className="font-display text-2xl font-bold text-[#1C1917] tabular-nums">
            {occupiedTables} / {state.tables.length} Tables
          </div>
          <div className="mt-1.5 text-xs text-[#78716C] tabular-nums">
            {occupancyPct}% occupied · {state.tables.filter((t) => t.status === 'available').length} open now
          </div>
        </div>

        <div className="bg-white border border-[#E8E2D8] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#78716C]">Average Bill Size</span>
            <div className="w-8 h-8 rounded-xl bg-[#FAF8F5] text-[#3D6B7D] flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="font-display text-2xl font-bold text-[#1C1917] tabular-nums">
            {formatCurrency(avgTicket)}
          </div>
          <div className="mt-1.5 text-xs text-[#78716C] tabular-nums">
            {state.staff.filter((s) => s.shiftStatus === 'on-duty').length} staff currently on duty
          </div>
        </div>
      </section>

      {/* Row 2: Revenue Bar Chart + Payment Donut Chart */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 bg-white border border-[#E8E2D8] rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#1C1917]">
                Weekly Revenue & Order Volume
              </h2>
              <p className="text-xs text-[#78716C]">
                Today&apos;s coral bar updates live as bills are settled
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#F4F0EA] rounded-xl">
              <button
                type="button"
                onClick={() => setBarMetric('revenue')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  barMetric === 'revenue'
                    ? 'bg-white text-[#1C1917] shadow-sm'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                Revenue (₹)
              </button>
              <button
                type="button"
                onClick={() => setBarMetric('orders')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  barMetric === 'orders'
                    ? 'bg-white text-[#1C1917] shadow-sm'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                Orders Count
              </button>
            </div>
          </div>
          <RevenueBarChart data={weeklyBarData} metric={barMetric} />
        </div>

        <div className="xl:col-span-5 bg-white border border-[#E8E2D8] rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-base font-bold text-[#1C1917]">
                Payment Channels
              </h2>
              <p className="text-xs text-[#78716C]">
                UPI QR vs Cash vs Card distribution
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#F4F0EA] rounded-xl">
              <button
                type="button"
                onClick={() => setDonutScope('today')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  donutScope === 'today'
                    ? 'bg-white text-[#1C1917] shadow-sm'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                Today Live
              </button>
              <button
                type="button"
                onClick={() => setDonutScope('week')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  donutScope === 'week'
                    ? 'bg-white text-[#1C1917] shadow-sm'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                7-Day Total
              </button>
            </div>
          </div>
          <PaymentDonutChart segments={paymentSegments} />
          <div className="mt-5 pt-4 border-t border-[#E8E2D8] flex items-center justify-between text-xs">
            <span className="text-[#78716C]">
              Settle any open order to watch these charts update live
            </span>
            <button
              type="button"
              onClick={() => setActiveView('analytics')}
              className="text-[#D8553B] font-semibold hover:underline whitespace-nowrap cursor-pointer"
            >
              Full Analytics
            </button>
          </div>
        </div>
      </section>

      {/* Row 3: Recent Orders + Top-Selling Categories */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 bg-white border border-[#E8E2D8] rounded-2xl overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-[#E8E2D8] flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-[#1C1917]">Recent Orders</h2>
              <p className="text-xs text-[#78716C]">
                Advance kitchen tickets or open billing & payment simulation
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveView('orders')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#D8553B] hover:text-[#B6422C] cursor-pointer whitespace-nowrap"
            >
              All Orders
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8E2D8] text-[11px] font-medium text-[#78716C] bg-[#FAF8F5]/70">
                  <th className="py-2.5 px-5">Order</th>
                  <th className="py-2.5 px-3">Table & Guest</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                  <th className="py-2.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E2D8] text-sm">
                {recentOrders.map((ord) => {
                  const nextStatus = getNextOrderStatus(ord.status);
                  const statusTone =
                    ord.status === 'paid'
                      ? 'text-[#15803D]'
                      : ord.status === 'ready'
                      ? 'text-[#3D6B7D]'
                      : ord.status === 'preparing'
                      ? 'text-[#B45309]'
                      : ord.status === 'pending'
                      ? 'text-[#D8553B]'
                      : 'text-[#1C1917]';

                  return (
                    <tr key={ord.id} className="hover:bg-[#FAF8F5]/60 transition-colors">
                      <td className="py-3 px-5">
                        <div className="font-mono text-xs font-semibold text-[#1C1917]">
                          {ord.orderNumber}
                        </div>
                        <div className="text-[11px] text-[#78716C]">
                          {formatRelativeTime(ord.createdAt)} · {ord.source.toUpperCase()}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-[#1C1917] text-xs sm:text-sm">
                          {ord.tableNumber} · {ord.guestName}
                        </div>
                        <div className="text-[11px] text-[#78716C] tabular-nums">
                          {ord.items.reduce((s, i) => s + i.quantity, 0)} items · {ord.waiterName}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span className={`text-xs font-semibold ${statusTone}`}>
                          {getOrderStatusLabel(ord.status)}
                        </span>
                        {ord.paymentMethod && (
                          <div className="text-[10px] text-[#78716C] uppercase">
                            via {ord.paymentMethod}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs sm:text-sm font-semibold tabular-nums text-[#1C1917]">
                        {formatCurrency(ord.total)}
                      </td>
                      <td className="py-3 px-5 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {nextStatus && (
                            <button
                              type="button"
                              onClick={() => updateOrderStatus(ord.id, nextStatus)}
                              className="px-2.5 py-1.5 rounded-lg border border-[#E8E2D8] bg-white hover:border-[#EA6A50] text-[11px] font-medium text-[#1C1917] transition-colors whitespace-nowrap cursor-pointer"
                            >
                              Mark {getOrderStatusLabel(nextStatus)}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openBillingModal(ord.id)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                              ord.status === 'paid'
                                ? 'bg-[#F4F0EA] text-[#57534E] hover:bg-[#E8E2D8]'
                                : 'bg-[#EA6A50] text-white hover:bg-[#D8553B]'
                            }`}
                          >
                            <Receipt className="w-3 h-3" />
                            {ord.status === 'paid' ? 'Receipt' : 'Pay'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="xl:col-span-5 bg-white border border-[#E8E2D8] rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-display text-base font-bold text-[#1C1917]">
                Top-Selling Categories
              </h2>
              <p className="text-xs text-[#78716C]">
                Ranked by order value across active & settled bills
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveView('menu')}
              className="text-xs font-semibold text-[#D8553B] hover:underline cursor-pointer whitespace-nowrap"
            >
              Edit Menu
            </button>
          </div>

          <div className="space-y-4">
            {topCategories.map((cat) => (
              <div key={cat.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#1C1917]">{cat.name}</span>
                  <span className="font-mono tabular-nums text-[#57534E]">
                    {cat.units} dishes · <strong className="text-[#1C1917]">{formatCurrency(cat.revenue)}</strong>
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#F4F0EA] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.max(4, cat.pct)}%`, backgroundColor: cat.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Row 4: Staff on Duty + Inventory Watch */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 bg-white border border-[#E8E2D8] rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#EA6A50]" />
              <h2 className="font-display text-base font-bold text-[#1C1917]">Staff on Duty</h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveView('staff')}
              className="text-xs font-semibold text-[#D8553B] hover:underline cursor-pointer whitespace-nowrap"
            >
              Manage Roster
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {staffOnDuty.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[#E8E2D8] bg-[#FAF8F5]/50"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-9 h-9 rounded-xl text-white text-xs font-bold flex items-center justify-center shrink-0"
                    style={{ backgroundColor: member.accentColor }}
                  >
                    {member.avatarInitials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#1C1917] truncate">
                      {member.name}
                    </div>
                    <div className="text-[11px] text-[#78716C] truncate">
                      {member.role} · {member.assignedZone}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => cycleStaffShift(member.id)}
                  title="Click to cycle shift state"
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    member.shiftStatus === 'on-duty'
                      ? 'bg-[#ECFDF5] text-[#15803D] hover:bg-[#D1FAE5]'
                      : 'bg-[#FFFBEB] text-[#B45309] hover:bg-[#FEF3C7]'
                  }`}
                >
                  {member.shiftStatus === 'on-duty' ? 'On Duty' : 'On Break'}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="xl:col-span-5 bg-white border border-[#E8E2D8] rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <ChefHat className="w-4 h-4 text-[#EA6A50]" />
              <h2 className="font-display text-base font-bold text-[#1C1917]">
                Kitchen Stock Watch
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveView('menu')}
              className="text-xs font-semibold text-[#D8553B] hover:underline cursor-pointer whitespace-nowrap"
            >
              Inventory
            </button>
          </div>

          {lowStockItems.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <CheckCircle2 className="w-7 h-7 text-[#15803D] mx-auto" />
              <div className="text-sm font-medium text-[#1C1917]">All dishes well stocked</div>
              <p className="text-xs text-[#78716C]">
                Place new orders or adjust inventory to test stock alerts.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {lowStockItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[#E8E2D8] bg-[#FAF8F5]/60"
                >
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-semibold text-[#1C1917] truncate">
                      {item.name}
                    </div>
                    <div className="text-[11px] text-[#B45309] tabular-nums">
                      {item.stock === 0
                        ? 'Out of stock · Hidden from QR menu'
                        : `Only ${item.stock} portions left`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => adjustStock(item.id, 10)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#E8E2D8] hover:border-[#EA6A50] text-xs font-semibold text-[#1C1917] shrink-0 cursor-pointer transition-colors"
                  >
                    <PackagePlus className="w-3.5 h-3.5 text-[#EA6A50]" />
                    +10
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
