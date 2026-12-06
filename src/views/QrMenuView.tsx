import React, { useMemo, useState } from 'react';
import { CheckCircle2, Minus, Plus, QrCode, ShoppingBag, Smartphone, Utensils } from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { computeOrderTotals } from '../data/seedData';
import { formatCurrency } from '../utils/formatters';

function TableQrSvg({ tableNumber }: { tableNumber: string }) {
  const matrix = useMemo(() => {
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

    let seed = 42;
    for (let i = 0; i < tableNumber.length; i++) {
      seed = (seed * 37 + tableNumber.charCodeAt(i)) % 99991;
    }
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if ((r < 8 && c < 8) || (r < 8 && c >= size - 8) || (r >= size - 8 && c < 8)) continue;
        seed = (seed * 1664525 + 1013904223) & 0x7fffffff;
        grid[r][c] = (seed % 10) < 5;
      }
    }
    return grid;
  }, [tableNumber]);

  return (
    <svg
      viewBox="0 0 21 21"
      className="w-36 h-36 bg-white p-2 rounded-xl border border-[#E8E2D8]"
      aria-label={`QR code for table ${tableNumber}`}
    >
      {matrix.map((row, r) =>
        row.map((on, c) =>
          on ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#1C1917" /> : null
        )
      )}
    </svg>
  );
}

export function QrMenuView() {
  const { state, createOrder, setActiveView } = useDemo();
  const [selectedTableId, setSelectedTableId] = useState<string>(state.tables[0]?.id || '');
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [guestName, setGuestName] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [lastPlacedOrderNum, setLastPlacedOrderNum] = useState<string | null>(null);

  const selectedTable = state.tables.find((t) => t.id === selectedTableId) || state.tables[0];

  const availableItems = useMemo(() => {
    return state.menuItems.filter((item) => {
      if (selectedCat !== 'all' && item.categoryId !== selectedCat) return false;
      return true;
    });
  }, [state.menuItems, selectedCat]);

  const adjustItem = (id: string, delta: number) => {
    const item = state.menuItems.find((m) => m.id === id);
    if (!item || !item.available || item.stock <= 0) return;
    setCart((prev) => {
      const next = Math.min(item.stock, Math.max(0, (prev[id] || 0) + delta));
      const copy = { ...prev };
      if (next === 0) delete copy[id];
      else copy[id] = next;
      return copy;
    });
  };

  const cartItemsList = useMemo(() => {
    return Object.entries(cart)
      .map(([menuItemId, quantity]) => {
        const m = state.menuItems.find((item) => item.id === menuItemId);
        if (!m) return null;
        return {
          id: menuItemId,
          menuItemId,
          name: m.name,
          categoryId: m.categoryId,
          price: m.price,
          quantity,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [cart, state.menuItems]);

  const totals = computeOrderTotals(cartItemsList, 0);

  const handlePlaceQrOrder = () => {
    if (!selectedTable || cartItemsList.length === 0) return;
    const created = createOrder({
      tableId: selectedTable.id,
      guestName: guestName.trim() || selectedTable.guestName || `QR Guest (${selectedTable.number})`,
      source: 'qr',
      items: cartItemsList.map((i) => ({ menuItemId: i.menuItemId, quantity: i.quantity })),
    });
    if (created) {
      setLastPlacedOrderNum(created.orderNumber);
      setCart({});
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left: Customer QR Self-Order Simulator */}
      <div className="xl:col-span-8 space-y-5">
        <div className="bg-white border border-[#E8E2D8] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFF3F0] text-[#EA6A50] flex items-center justify-center">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#1C1917]">
                Interactive Guest QR Menu Simulator
              </h2>
              <p className="text-xs text-[#78716C]">
                Test ordering as a seated guest — orders flow straight to Waiter Station & Admin Dashboard
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="qr-table-select" className="text-xs font-medium text-[#57534E]">
              Table:
            </label>
            <select
              id="qr-table-select"
              value={selectedTable?.id || ''}
              onChange={(e) => {
                setSelectedTableId(e.target.value);
                setLastPlacedOrderNum(null);
              }}
              className="px-3 py-2 text-xs font-semibold rounded-xl border border-[#E8E2D8] bg-[#FAF8F5]"
            >
              {state.tables.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.number} ({t.zone})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCat('all')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
              selectedCat === 'all'
                ? 'bg-[#EA6A50] text-white'
                : 'bg-white border border-[#E8E2D8] text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            Full Menu
          </button>
          {state.categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCat(cat.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                selectedCat === cat.id
                  ? 'bg-[#EA6A50] text-white'
                  : 'bg-white border border-[#E8E2D8] text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Guest Dish Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {availableItems.map((item) => {
            const qty = cart[item.id] || 0;
            const unavailable = !item.available || item.stock <= 0;

            return (
              <div
                key={item.id}
                className={`bg-white border border-[#E8E2D8] rounded-2xl overflow-hidden flex flex-col justify-between ${
                  unavailable ? 'opacity-60' : ''
                }`}
              >
                {item.image ? (
                  <div className="h-40 w-full bg-[#F4F0EA] overflow-hidden">
                    <img
                      src={item.image}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="h-16 bg-[#FAF8F5] border-b border-[#F4F0EA] px-4 flex items-center justify-between">
                    <span className="text-[11px] font-medium text-[#78716C] flex items-center gap-1.5">
                      <Utensils className="w-3.5 h-3.5 text-[#EA6A50]" />
                      {state.categories.find((c) => c.id === item.categoryId)?.name}
                    </span>
                    <span className="text-[11px] font-mono text-[#78716C]">
                      {item.dietary.toUpperCase()}
                    </span>
                  </div>
                )}

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-sm font-bold text-[#1C1917]">
                        {item.name}
                      </h3>
                      <span className="font-mono text-sm font-bold text-[#1C1917] tabular-nums shrink-0">
                        {formatCurrency(item.price)}
                      </span>
                    </div>
                    <p className="text-xs text-[#57534E] mt-1">{item.description}</p>
                    <div className="text-[11px] text-[#78716C] mt-1.5">
                      {item.dietary.toUpperCase()} · {item.prepMinutes} mins
                      {item.popular ? ' · House Favorite' : ''}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#F4F0EA] flex items-center justify-between">
                    {unavailable ? (
                      <span className="text-xs font-semibold text-[#DC2626]">
                        Currently Sold Out
                      </span>
                    ) : qty > 0 ? (
                      <div className="flex items-center justify-between w-full">
                        <span className="text-xs font-medium text-[#D8553B]">Added to table tray</span>
                        <div className="inline-flex items-center gap-2 bg-[#FFF3F0] border border-[#FBC5B8] rounded-xl px-2 py-1">
                          <button
                            type="button"
                            onClick={() => adjustItem(item.id, -1)}
                            className="p-0.5 text-[#D8553B] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="font-mono text-xs font-bold tabular-nums w-4 text-center">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustItem(item.id, 1)}
                            className="p-0.5 text-[#D8553B] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => adjustItem(item.id, 1)}
                        className="w-full py-2 rounded-xl border border-[#E8E2D8] hover:border-[#EA6A50] hover:bg-[#FFF3F0] text-xs font-semibold text-[#1C1917] transition-colors cursor-pointer"
                      >
                        + Add to Order
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right: Guest Table Tray & Printable QR Standee */}
      <div className="xl:col-span-4 space-y-5 xl:sticky xl:top-20">
        {/* Table Tray */}
        <div className="bg-white border border-[#E8E2D8] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E8E2D8]">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#EA6A50]" />
              <h3 className="font-display text-base font-bold text-[#1C1917]">
                Table {selectedTable?.number} Tray
              </h3>
            </div>
            <span className="text-xs font-mono text-[#78716C] tabular-nums">
              {cartItemsList.reduce((s, i) => s + i.quantity, 0)} items
            </span>
          </div>

          {lastPlacedOrderNum && cartItemsList.length === 0 && (
            <div className="p-4 rounded-xl bg-[#ECFDF5] border border-[#BBF7D0] space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#15803D]">
                <CheckCircle2 className="w-4 h-4" />
                Order {lastPlacedOrderNum} Sent to Kitchen!
              </div>
              <p className="text-[11px] text-[#166534]">
                Your self-service QR order is now live in the Orders queue and Waiter Station.
              </p>
              <button
                type="button"
                onClick={() => setActiveView('orders')}
                className="text-xs font-semibold text-[#15803D] underline cursor-pointer"
              >
                Track in Orders View
              </button>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-medium text-[#57534E] mb-1">
              Your Name (Optional)
            </label>
            <input
              type="text"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder={selectedTable?.guestName || 'Guest name'}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#E8E2D8] bg-[#FAF8F5]"
            />
          </div>

          {cartItemsList.length === 0 ? (
            <div className="py-6 text-center text-xs text-[#78716C]">
              Select dishes from the menu to place a QR table order.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-56 overflow-y-auto">
              {cartItemsList.map((item) => (
                <div key={item.menuItemId} className="flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-medium text-[#1C1917] truncate">{item.name}</div>
                    <div className="text-[11px] text-[#78716C] font-mono tabular-nums">
                      {item.quantity} × {formatCurrency(item.price)}
                    </div>
                  </div>
                  <span className="font-mono font-semibold tabular-nums shrink-0">
                    {formatCurrency(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="pt-3 border-t border-[#E8E2D8] space-y-1.5 text-xs">
            <div className="flex justify-between text-[#57534E]">
              <span>Subtotal + Taxes</span>
              <span className="font-mono font-bold text-[#1C1917] tabular-nums">
                {formatCurrency(totals.total)}
              </span>
            </div>
            <button
              type="button"
              disabled={cartItemsList.length === 0}
              onClick={handlePlaceQrOrder}
              className="w-full mt-2 py-2.5 rounded-xl bg-[#EA6A50] hover:bg-[#D8553B] disabled:bg-[#E8E2D8] disabled:text-[#78716C] text-white text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              Submit Self-Service Order
            </button>
          </div>
        </div>

        {/* Table QR Card Preview */}
        <div className="bg-white border border-[#E8E2D8] rounded-2xl p-5 flex flex-col items-center text-center space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#57534E]">
            <QrCode className="w-4 h-4 text-[#EA6A50]" />
            Table QR Standee Preview
          </div>
          <TableQrSvg tableNumber={selectedTable?.number || 'T-01'} />
          <div>
            <div className="font-display text-sm font-bold text-[#1C1917]">
              {state.restaurantName} · Table {selectedTable?.number}
            </div>
            <div className="text-[11px] text-[#78716C] mt-0.5">
              {selectedTable?.zone} · Scan to browse menu & order
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
