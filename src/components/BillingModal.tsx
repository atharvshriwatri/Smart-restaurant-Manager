import React, { useMemo, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  QrCode,
  Receipt,
  Smartphone,
  X,
} from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { computeOrderTotals } from '../data/seedData';
import { PaymentMethod, TableStatus } from '../types/restaurant';
import { formatCurrency, formatTime } from '../utils/formatters';

function DeterministicUpiQr({ value }: { value: string }) {
  // Deterministic 21x21 visual QR matrix for realistic UPI demo presentation
  const cells = useMemo(() => {
    const size = 21;
    const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

    const drawFinder = (r0: number, c0: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          grid[r0 + r][c0 + c] = isBorder || isCenter;
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    let seed = 0;
    for (let i = 0; i < value.length; i++) {
      seed = (seed * 31 + value.charCodeAt(i)) % 999983;
    }

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const inTopLeft = r < 8 && c < 8;
        const inTopRight = r < 8 && c >= size - 8;
        const inBottomLeft = r >= size - 8 && c < 8;
        if (inTopLeft || inTopRight || inBottomLeft) continue;
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        grid[r][c] = (seed % 10) < 5;
      }
    }
    return grid;
  }, [value]);

  return (
    <svg
      viewBox="0 0 21 21"
      className="w-36 h-36 bg-white p-2 rounded-lg border border-[#E8E2D8]"
      aria-label="Simulated UPI QR Code"
    >
      {cells.map((row, r) =>
        row.map((filled, c) =>
          filled ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#1C1917" /> : null
        )
      )}
    </svg>
  );
}

export function BillingModal() {
  const { state, billingOrderId, closeBillingModal, processPayment, pushToast } = useDemo();
  const order = state.orders.find((o) => o.id === billingOrderId);

  const [method, setMethod] = useState<Exclude<PaymentMethod, null>>('upi');
  const [discountInput, setDiscountInput] = useState<string>(() =>
    order ? String(order.discount || 0) : '0'
  );
  const [cashTenderedInput, setCashTenderedInput] = useState<string>('');
  const [upiRefInput, setUpiRefInput] = useState<string>(() =>
    `UPI-${Math.floor(4189000000 + Math.random() * 999999)}`
  );
  const [releaseTo, setReleaseTo] = useState<TableStatus>('cleaning');

  if (!order) return null;

  const isPaid = order.status === 'paid';
  const parsedDiscount = isPaid
    ? order.discount
    : Math.max(0, Math.min(order.subtotal, Number(discountInput) || 0));

  const previewTotals = isPaid
    ? {
        subtotal: order.subtotal,
        tax: order.tax,
        serviceCharge: order.serviceCharge,
        discount: order.discount,
        total: order.total,
      }
    : computeOrderTotals(order.items, parsedDiscount);

  const parsedCash = Number(cashTenderedInput) || previewTotals.total;
  const changeDue = Math.max(0, parsedCash - previewTotals.total);
  const cashSufficient = parsedCash >= previewTotals.total;

  const upiString = `upi://pay?pa=${state.upiId}&pn=${encodeURIComponent(
    state.restaurantName
  )}&am=${previewTotals.total}&cu=INR&tn=${order.orderNumber}`;

  const handleConfirmPayment = () => {
    if (isPaid) return;
    if (method === 'cash' && !cashSufficient) {
      pushToast('Insufficient cash amount', 'Tendered amount must cover the grand total.', 'warning');
      return;
    }
    processPayment(order.id, {
      method,
      discount: parsedDiscount,
      cashTendered: method === 'cash' ? parsedCash : undefined,
      upiRef: method === 'upi' ? upiRefInput || `UPI-${Date.now().toString().slice(-8)}` : undefined,
      releaseTableTo: releaseTo,
    });
  };

  const handleCopyUpi = () => {
    navigator.clipboard?.writeText(state.upiId).catch(() => {});
    pushToast('UPI ID copied', state.upiId, 'info');
  };

  const handleDownloadReceipt = () => {
    const lines = [
      `========================================`,
      `          ${state.restaurantName.toUpperCase()}`,
      `       ${state.branchLabel}`,
      `========================================`,
      `Receipt: ${order.orderNumber}`,
      `Table:   ${order.tableNumber}   Guest: ${order.guestName}`,
      `Waiter:  ${order.waiterName}`,
      `Time:    ${new Date(order.createdAt).toLocaleString('en-IN')}`,
      `----------------------------------------`,
      ...order.items.map(
        (i) =>
          `${i.quantity}x ${i.name.padEnd(24).slice(0, 24)} ${formatCurrency(i.price * i.quantity)}`
      ),
      `----------------------------------------`,
      `Subtotal:          ${formatCurrency(previewTotals.subtotal)}`,
      `Service Chg (5%):  ${formatCurrency(previewTotals.serviceCharge)}`,
      `GST (5%):          ${formatCurrency(previewTotals.tax)}`,
      ...(previewTotals.discount > 0
        ? [`Discount:         -${formatCurrency(previewTotals.discount)}`]
        : []),
      `GRAND TOTAL:       ${formatCurrency(previewTotals.total)}`,
      `----------------------------------------`,
      `Status: ${isPaid ? `PAID (${order.paymentMethod?.toUpperCase()})` : 'UNPAID PREVIEW'}`,
      ...(order.upiRef ? [`UPI Ref: ${order.upiRef}`] : []),
      ...(order.cashTendered ? [`Cash Tendered: ${formatCurrency(order.cashTendered)}`] : []),
      `========================================`,
      `      Thank you for dining with us!`,
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${order.orderNumber}-receipt.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    pushToast('Receipt downloaded', `${order.orderNumber}-receipt.txt`, 'info');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="billing-modal-title"
    >
      <div className="bg-white border border-[#E8E2D8] rounded-2xl w-full max-w-4xl overflow-hidden shadow-xl my-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8E2D8] bg-[#FAF8F5]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#FFF3F0] text-[#EA6A50] flex items-center justify-center">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h2 id="billing-modal-title" className="text-base font-bold text-[#1C1917]">
                Billing & Payment Settlement · {order.orderNumber}
              </h2>
              <p className="text-xs text-[#78716C]">
                Table {order.tableNumber} · {order.guestName} · Served by {order.waiterName}
              </p>
            </div>
          </div>
          <button
            onClick={closeBillingModal}
            className="p-2 rounded-lg text-[#78716C] hover:text-[#1C1917] hover:bg-[#EFEAE2] transition-colors"
            aria-label="Close billing modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E8E2D8]">
          {/* Left: Thermal Receipt Preview */}
          <div className="lg:col-span-6 p-6 bg-[#FAF8F5]/60">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-[#57534E]">Tax Invoice Preview</span>
              <button
                onClick={handleDownloadReceipt}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D8553B] hover:text-[#B6422C] transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Download Receipt
              </button>
            </div>

            <div className="bg-white border border-[#E8E2D8] rounded-xl p-5 font-mono text-xs text-[#1C1917] space-y-4">
              <div className="text-center border-b border-dashed border-[#DFD8CE] pb-3">
                <div className="font-display text-base font-bold tracking-tight">
                  {state.restaurantName}
                </div>
                <div className="text-[11px] text-[#78716C]">{state.branchLabel}</div>
                <div className="text-[11px] text-[#78716C] mt-1">
                  GSTIN: 29DEMO0000A1Z5 · {formatTime(order.createdAt)}
                </div>
              </div>

              <div className="flex justify-between text-[11px] text-[#57534E]">
                <span>Bill: {order.orderNumber}</span>
                <span>Table: {order.tableNumber}</span>
              </div>

              <div className="border-t border-b border-dashed border-[#DFD8CE] py-3 space-y-2">
                {order.items.map((item) => (
                  <div key={item.id} className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[#1C1917] font-medium truncate">
                        {item.quantity} × {item.name}
                      </div>
                      <div className="text-[10px] text-[#78716C] tabular-nums">
                        @ {formatCurrency(item.price)} each
                      </div>
                    </div>
                    <span className="tabular-nums font-medium shrink-0">
                      {formatCurrency(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 text-[11px]">
                <div className="flex justify-between text-[#57534E]">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatCurrency(previewTotals.subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#57534E]">
                  <span>Service Charge (5%)</span>
                  <span className="tabular-nums">{formatCurrency(previewTotals.serviceCharge)}</span>
                </div>
                <div className="flex justify-between text-[#57534E]">
                  <span>GST (5%)</span>
                  <span className="tabular-nums">{formatCurrency(previewTotals.tax)}</span>
                </div>
                {previewTotals.discount > 0 && (
                  <div className="flex justify-between text-[#15803D]">
                    <span>Demo Discount</span>
                    <span className="tabular-nums">-{formatCurrency(previewTotals.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold text-[#1C1917] pt-2 border-t border-dashed border-[#DFD8CE]">
                  <span>Grand Total</span>
                  <span className="tabular-nums">{formatCurrency(previewTotals.total)}</span>
                </div>
              </div>

              {isPaid && (
                <div className="mt-3 pt-3 border-t border-dashed border-[#DFD8CE] flex items-center justify-between text-[#15803D]">
                  <span className="font-semibold">
                    PAID VIA {order.paymentMethod?.toUpperCase()}
                  </span>
                  <span className="text-[11px] tabular-nums">
                    {order.upiRef
                      ? order.upiRef
                      : order.cashTendered
                      ? `Tendered ${formatCurrency(order.cashTendered)}`
                      : 'Confirmed'}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right: Interactive Payment Simulation */}
          <div className="lg:col-span-6 p-6 flex flex-col justify-between gap-5">
            {isPaid ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-6 space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-[#ECFDF5] text-[#15803D] flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-[#1C1917]">Payment Completed</h3>
                <p className="text-sm text-[#57534E] max-w-sm">
                  This bill of <span className="font-semibold tabular-nums">{formatCurrency(order.total)}</span> was settled via{' '}
                  <span className="font-semibold uppercase">{order.paymentMethod}</span>.
                </p>
                {order.cashTendered && order.cashTendered > order.total && (
                  <p className="text-xs text-[#78716C] tabular-nums">
                    Cash tendered: {formatCurrency(order.cashTendered)} · Change returned:{' '}
                    {formatCurrency(order.cashTendered - order.total)}
                  </p>
                )}
                <button
                  onClick={closeBillingModal}
                  className="mt-2 px-5 py-2.5 rounded-xl bg-[#1C1917] text-white text-sm font-medium hover:bg-[#332E2A] transition-colors"
                >
                  Done
                </button>
              </div>
            ) : (
              <>
                <div className="space-y-5">
                  {/* Discount & Table Release row */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#57534E] mb-1">
                        Promo / Discount (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={order.subtotal}
                        value={discountInput}
                        onChange={(e) => setDiscountInput(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-[#E8E2D8] bg-white focus:outline-none focus:border-[#EA6A50]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#57534E] mb-1">
                        Table Status After Pay
                      </label>
                      <select
                        value={releaseTo}
                        onChange={(e) => setReleaseTo(e.target.value as TableStatus)}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-[#E8E2D8] bg-white focus:outline-none focus:border-[#EA6A50]"
                      >
                        <option value="cleaning">Needs Cleaning</option>
                        <option value="available">Available Immediately</option>
                      </select>
                    </div>
                  </div>

                  {/* Payment Method Selector */}
                  <div>
                    <label className="block text-xs font-medium text-[#57534E] mb-2">
                      Select Payment Simulation Method
                    </label>
                    <div className="grid grid-cols-3 gap-2 p-1 bg-[#F4F0EA] rounded-xl">
                      <button
                        type="button"
                        onClick={() => setMethod('upi')}
                        className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                          method === 'upi'
                            ? 'bg-white text-[#1C1917] shadow-sm'
                            : 'text-[#57534E] hover:text-[#1C1917]'
                        }`}
                      >
                        <Smartphone className="w-3.5 h-3.5 text-[#EA6A50]" />
                        UPI QR
                      </button>
                      <button
                        type="button"
                        onClick={() => setMethod('cash')}
                        className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                          method === 'cash'
                            ? 'bg-white text-[#1C1917] shadow-sm'
                            : 'text-[#57534E] hover:text-[#1C1917]'
                        }`}
                      >
                        <Banknote className="w-3.5 h-3.5 text-[#B45309]" />
                        Cash
                      </button>
                      <button
                        type="button"
                        onClick={() => setMethod('card')}
                        className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                          method === 'card'
                            ? 'bg-white text-[#1C1917] shadow-sm'
                            : 'text-[#57534E] hover:text-[#1C1917]'
                        }`}
                      >
                        <CreditCard className="w-3.5 h-3.5 text-[#475569]" />
                        Card
                      </button>
                    </div>
                  </div>

                  {/* Method Specific Panel */}
                  {method === 'upi' && (
                    <div className="border border-[#E8E2D8] rounded-xl p-4 bg-[#FAF8F5] flex flex-col sm:flex-row items-center gap-4">
                      <DeterministicUpiQr value={upiString} />
                      <div className="flex-1 space-y-2.5 w-full">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1917]">
                          <QrCode className="w-3.5 h-3.5 text-[#EA6A50]" />
                          Scan with any UPI App (Demo)
                        </div>
                        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-white border border-[#E8E2D8] rounded-lg">
                          <span className="text-xs font-mono text-[#57534E] truncate">
                            {state.upiId}
                          </span>
                          <button
                            type="button"
                            onClick={handleCopyUpi}
                            className="text-xs font-medium text-[#EA6A50] hover:text-[#D8553B] shrink-0 flex items-center gap-1"
                          >
                            <Copy className="w-3 h-3" />
                            Copy
                          </button>
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#78716C] mb-1">
                            Simulated Transaction Ref
                          </label>
                          <input
                            type="text"
                            value={upiRefInput}
                            onChange={(e) => setUpiRefInput(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-[#E8E2D8] bg-white"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {method === 'cash' && (
                    <div className="border border-[#E8E2D8] rounded-xl p-4 bg-[#FAF8F5] space-y-3">
                      <div>
                        <label className="block text-xs font-medium text-[#57534E] mb-1.5">
                          Cash Tendered by Guest (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          placeholder={String(previewTotals.total)}
                          value={cashTenderedInput}
                          onChange={(e) => setCashTenderedInput(e.target.value)}
                          className="w-full px-3 py-2 text-base font-mono font-semibold tabular-nums rounded-lg border border-[#E8E2D8] bg-white focus:outline-none focus:border-[#EA6A50]"
                        />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {[previewTotals.total, 1000, 2000, 3000, 5000].map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => setCashTenderedInput(String(amt))}
                            className="px-2.5 py-1 text-xs font-mono tabular-nums rounded-lg border border-[#E8E2D8] bg-white hover:border-[#EA6A50] text-[#1C1917] transition-colors"
                          >
                            {amt === previewTotals.total ? `Exact (${formatCurrency(amt)})` : formatCurrency(amt)}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-[#E8E2D8] text-sm">
                        <span className="text-[#57534E]">Change to Return</span>
                        <span
                          className={`font-mono font-bold tabular-nums ${
                            cashSufficient ? 'text-[#15803D]' : 'text-[#DC2626]'
                          }`}
                        >
                          {cashSufficient ? formatCurrency(changeDue) : 'Insufficient Cash'}
                        </span>
                      </div>
                    </div>
                  )}

                  {method === 'card' && (
                    <div className="border border-[#E8E2D8] rounded-xl p-4 bg-[#FAF8F5] space-y-2">
                      <div className="text-xs font-semibold text-[#1C1917]">
                        POS Terminal Simulation
                      </div>
                      <p className="text-xs text-[#57534E]">
                        Simulates tapping or inserting a Visa / Mastercard / RuPay card on the counter EDC terminal for{' '}
                        <span className="font-mono font-semibold text-[#1C1917] tabular-nums">
                          {formatCurrency(previewTotals.total)}
                        </span>
                        .
                      </p>
                    </div>
                  )}
                </div>

                {/* Confirm Action */}
                <div className="flex items-center justify-between gap-3 pt-4 border-t border-[#E8E2D8]">
                  <div>
                    <div className="text-[11px] text-[#78716C]">Amount Due</div>
                    <div className="text-xl font-bold font-display text-[#1C1917] tabular-nums">
                      {formatCurrency(previewTotals.total)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleConfirmPayment}
                    className="px-5 py-2.5 rounded-xl bg-[#EA6A50] hover:bg-[#D8553B] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {method === 'upi'
                      ? 'Simulate UPI Payment'
                      : method === 'cash'
                      ? 'Confirm Cash Settlement'
                      : 'Simulate Card Payment'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
