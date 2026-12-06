import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { PaymentDonutChart, RevenueBarChart } from '../components/Charts';
import { useDemo } from '../context/DemoContext';
import { exportOrdersCsv, formatCurrency } from '../utils/formatters';

export function AnalyticsView() {
  const { state } = useDemo();
  const [scope, setScope] = useState<'week' | 'today'>('week');

  const todayPaid = useMemo(
    () => state.orders.filter((o) => o.status === 'paid'),
    [state.orders]
  );

  const todayRevenue = todayPaid.reduce((s, o) => s + o.total, 0);
  const weekHistoricalRevenue = state.historicalDays.reduce((s, d) => s + d.revenue, 0);
  const weekHistoricalOrders = state.historicalDays.reduce((s, d) => s + d.orders, 0);

  const totalRevenue = scope === 'today' ? todayRevenue : weekHistoricalRevenue + todayRevenue;
  const totalOrders =
    scope === 'today' ? todayPaid.length : weekHistoricalOrders + todayPaid.length;
  const avgBill = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

  const paymentSegments = useMemo(() => {
    const tUpi = todayPaid.filter((o) => o.paymentMethod === 'upi');
    const tCash = todayPaid.filter((o) => o.paymentMethod === 'cash');
    const tCard = todayPaid.filter((o) => o.paymentMethod === 'card');

    const tUpiSum = tUpi.reduce((s, o) => s + o.total, 0);
    const tCashSum = tCash.reduce((s, o) => s + o.total, 0);
    const tCardSum = tCard.reduce((s, o) => s + o.total, 0);

    if (scope === 'today') {
      return [
        { key: 'upi', label: 'UPI / QR', amount: tUpiSum, count: tUpi.length, color: '#EA6A50' },
        { key: 'cash', label: 'Cash', amount: tCashSum, count: tCash.length, color: '#E09F3E' },
        { key: 'card', label: 'Card POS', amount: tCardSum, count: tCard.length, color: '#475569' },
      ];
    }

    const hUpi = state.historicalDays.reduce((s, d) => s + d.upiTotal, 0);
    const hCash = state.historicalDays.reduce((s, d) => s + d.cashTotal, 0);
    const hCard = state.historicalDays.reduce((s, d) => s + d.cardTotal, 0);

    return [
      { key: 'upi', label: 'UPI / QR', amount: hUpi + tUpiSum, count: 58 + tUpi.length, color: '#EA6A50' },
      { key: 'cash', label: 'Cash', amount: hCash + tCashSum, count: 39 + tCash.length, color: '#E09F3E' },
      { key: 'card', label: 'Card POS', amount: hCard + tCardSum, count: 19 + tCard.length, color: '#475569' },
    ];
  }, [todayPaid, scope, state.historicalDays]);

  const upiShare = useMemo(() => {
    const upiSeg = paymentSegments.find((s) => s.key === 'upi');
    const sum = paymentSegments.reduce((s, x) => s + x.amount, 0);
    return sum > 0 && upiSeg ? Math.round((upiSeg.amount / sum) * 100) : 0;
  }, [paymentSegments]);

  const barPoints = useMemo(() => {
    const pts = state.historicalDays.map((d) => ({
      label: d.day,
      subLabel: d.dateLabel,
      revenue: d.revenue,
      orders: d.orders,
    }));
    pts.push({
      label: 'Today',
      subLabel: 'Live',
      revenue: todayRevenue,
      orders: todayPaid.length,
    });
    return pts.map((p, idx) => ({ ...p, highlight: idx === pts.length - 1 }));
  }, [state.historicalDays, todayRevenue, todayPaid.length]);

  const topDishes = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; revenue: number; stock: number }>();
    state.orders.forEach((ord) => {
      ord.items.forEach((it) => {
        const menu = state.menuItems.find((m) => m.id === it.menuItemId);
        const cur = map.get(it.menuItemId) || {
          name: it.name,
          qty: 0,
          revenue: 0,
          stock: menu?.stock ?? 0,
        };
        cur.qty += it.quantity;
        cur.revenue += it.price * it.quantity;
        map.set(it.menuItemId, cur);
      });
    });
    return Array.from(map.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 7);
  }, [state.orders, state.menuItems]);

  const sourceBreakdown = useMemo(() => {
    const sources: Array<{ key: 'waiter' | 'qr' | 'reception'; label: string }> = [
      { key: 'waiter', label: 'Waiter Station POS' },
      { key: 'qr', label: 'QR Table Self-Order' },
      { key: 'reception', label: 'Reception Desk' },
    ];
    return sources.map((src) => {
      const matching = state.orders.filter((o) => o.source === src.key);
      return {
        ...src,
        count: matching.length,
        value: matching.reduce((s, o) => s + o.total, 0),
      };
    });
  }, [state.orders]);

  return (
    <div className="space-y-6">
      {/* Controls Bar */}
      <div className="bg-white border border-[#E8E2D8] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#F4F0EA] rounded-xl">
          <button
            type="button"
            onClick={() => setScope('week')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              scope === 'week' ? 'bg-white text-[#1C1917] shadow-sm' : 'text-[#57534E]'
            }`}
          >
            7-Day Rolling View
          </button>
          <button
            type="button"
            onClick={() => setScope('today')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              scope === 'today' ? 'bg-white text-[#1C1917] shadow-sm' : 'text-[#57534E]'
            }`}
          >
            Today Live Only
          </button>
        </div>

        <button
          type="button"
          onClick={() => exportOrdersCsv(state.orders)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E8E2D8] bg-white hover:border-[#EA6A50] text-xs font-semibold text-[#1C1917] cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-[#EA6A50]" />
          Download Orders CSV
        </button>
      </div>

      {/* KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E8E2D8] rounded-2xl p-5">
          <div className="text-xs text-[#78716C]">
            {scope === 'today' ? "Today's Settled Revenue" : '7-Day Settled Revenue'}
          </div>
          <div className="font-display text-2xl font-bold text-[#1C1917] tabular-nums mt-1">
            {formatCurrency(totalRevenue)}
          </div>
        </div>
        <div className="bg-white border border-[#E8E2D8] rounded-2xl p-5">
          <div className="text-xs text-[#78716C]">Settled Orders</div>
          <div className="font-display text-2xl font-bold text-[#1C1917] tabular-nums mt-1">
            {totalOrders}
          </div>
        </div>
        <div className="bg-white border border-[#E8E2D8] rounded-2xl p-5">
          <div className="text-xs text-[#78716C]">Average Bill Value</div>
          <div className="font-display text-2xl font-bold text-[#1C1917] tabular-nums mt-1">
            {formatCurrency(avgBill)}
          </div>
        </div>
        <div className="bg-white border border-[#E8E2D8] rounded-2xl p-5">
          <div className="text-xs text-[#78716C]">UPI Digital Share</div>
          <div className="font-display text-2xl font-bold text-[#EA6A50] tabular-nums mt-1">
            {upiShare}%
          </div>
        </div>
      </section>

      {/* Charts */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 bg-white border border-[#E8E2D8] rounded-2xl p-5 sm:p-6">
          <h2 className="font-display text-base font-bold text-[#1C1917]">
            Daily Revenue Trajectory
          </h2>
          <p className="text-xs text-[#78716C] mb-4">
            Hover any bar for daily order volume and total revenue
          </p>
          <RevenueBarChart data={barPoints} metric="revenue" />
        </div>

        <div className="xl:col-span-5 bg-white border border-[#E8E2D8] rounded-2xl p-5 sm:p-6">
          <h2 className="font-display text-base font-bold text-[#1C1917]">
            Payment Channel Split
          </h2>
          <p className="text-xs text-[#78716C] mb-5">
            Live breakdown across UPI, Cash, and Card settlements
          </p>
          <PaymentDonutChart segments={paymentSegments} />
        </div>
      </section>

      {/* Top Dishes + Order Channels */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 bg-white border border-[#E8E2D8] rounded-2xl overflow-hidden">
          <div className="px-5 sm:px-6 py-4 border-b border-[#E8E2D8]">
            <h2 className="font-display text-base font-bold text-[#1C1917]">
              Top Performing Dishes
            </h2>
            <p className="text-xs text-[#78716C]">
              Ranked across all today&apos;s active and settled orders
            </p>
          </div>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E8E2D8] text-[11px] font-medium text-[#78716C] bg-[#FAF8F5]/70">
                <th className="py-2.5 px-5">Dish Name</th>
                <th className="py-2.5 px-3 text-right">Units Sold</th>
                <th className="py-2.5 px-3 text-right">Remaining Stock</th>
                <th className="py-2.5 px-5 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E2D8] text-xs sm:text-sm">
              {topDishes.map((dish) => (
                <tr key={dish.name} className="hover:bg-[#FAF8F5]/50">
                  <td className="py-3 px-5 font-medium text-[#1C1917]">{dish.name}</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-[#57534E]">
                    {dish.qty}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-[#57534E]">
                    {dish.stock}
                  </td>
                  <td className="py-3 px-5 text-right font-mono font-semibold tabular-nums text-[#1C1917]">
                    {formatCurrency(dish.revenue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="xl:col-span-5 bg-white border border-[#E8E2D8] rounded-2xl p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#1C1917]">
              Order Intake Channels
            </h2>
            <p className="text-xs text-[#78716C]">
              Live comparison between Waiter POS, QR Table Menu, and Reception
            </p>
          </div>
          <div className="space-y-3">
            {sourceBreakdown.map((src) => (
              <div
                key={src.key}
                className="p-4 rounded-xl border border-[#E8E2D8] bg-[#FAF8F5]/60 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-semibold text-[#1C1917]">{src.label}</div>
                  <div className="text-xs text-[#78716C] tabular-nums">
                    {src.count} {src.count === 1 ? 'order' : 'orders'} placed today
                  </div>
                </div>
                <div className="font-mono text-sm font-bold text-[#1C1917] tabular-nums">
                  {formatCurrency(src.value)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
