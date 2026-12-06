import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChefHat,
  Minus,
  Plus,
  Receipt,
  Search,
  Send,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { computeOrderTotals } from '../data/seedData';
import { DietaryType, OrderItem } from '../types/restaurant';
import {
  formatCurrency,
  formatRelativeTime,
  getNextOrderStatus,
  getOrderStatusLabel,
} from '../utils/formatters';

interface CartDraftItem {
  menuItemId: string;
  name: string;
  categoryId: string;
  price: number;
  quantity: number;
  notes: string;
}

export function WaiterDashboard() {
  const {
    state,
    createOrder,
    appendItemsToOrder,
    updateOrderStatus,
    openBillingModal,
  } = useDemo();

  const [selectedTableId, setSelectedTableId] = useState<string>(
    () => state.tables.find((t) => t.status === 'occupied')?.id || state.tables[0]?.id || ''
  );
  const [guestName, setGuestName] = useState('');
  const [selectedWaiterId, setSelectedWaiterId] = useState<string>(
    () =>
      state.staff.find((s) => s.role === 'Senior Waiter' || s.role === 'Waiter')?.id ||
      state.staff[0]?.id ||
      ''
  );
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [dietaryFilter, setDietaryFilter] = useState<DietaryType | 'all'>('all');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartDraftItem[]>([]);

  const selectedTable = state.tables.find((t) => t.id === selectedTableId);
  const activeOrderForTable = state.orders.find(
    (o) => o.tableId === selectedTableId && o.status !== 'paid'
  );

  const waiters = state.staff.filter(
    (s) => s.role === 'Waiter' || s.role === 'Senior Waiter' || s.role === 'Manager'
  );

  const filteredMenu = useMemo(() => {
    return state.menuItems.filter((item) => {
      if (categoryFilter !== 'all' && item.categoryId !== categoryFilter) return false;
      if (dietaryFilter !== 'all' && item.dietary !== dietaryFilter) return false;
      if (
        search.trim() &&
        !item.name.toLowerCase().includes(search.toLowerCase()) &&
        !item.description.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [state.menuItems, categoryFilter, dietaryFilter, search]);

  const addToCart = (menuItemId: string) => {
    const item = state.menuItems.find((m) => m.id === menuItemId);
    if (!item || !item.available || item.stock <= 0) return;

    setCart((prev) => {
      const existing = prev.find((c) => c.menuItemId === menuItemId);
      if (existing) {
        if (existing.quantity >= item.stock) return prev;
        return prev.map((c) =>
          c.menuItemId === menuItemId ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [
        ...prev,
        {
          menuItemId: item.id,
          name: item.name,
          categoryId: item.categoryId,
          price: item.price,
          quantity: 1,
          notes: '',
        },
      ];
    });
  };

  const updateCartQty = (menuItemId: string, delta: number) => {
    const menuItem = state.menuItems.find((m) => m.id === menuItemId);
    setCart((prev) =>
      prev
        .map((c) => {
          if (c.menuItemId !== menuItemId) return c;
          const maxStock = menuItem?.stock ?? 99;
          const next = Math.min(maxStock, c.quantity + delta);
          return { ...c, quantity: next };
        })
        .filter((c) => c.quantity > 0)
    );
  };

  const updateCartNotes = (menuItemId: string, notes: string) => {
    setCart((prev) => prev.map((c) => (c.menuItemId === menuItemId ? { ...c, notes } : c)));
  };

  const cartTotals = useMemo(() => {
    const asOrderItems: OrderItem[] = cart.map((c, idx) => ({
      id: `draft-${idx}`,
      menuItemId: c.menuItemId,
      name: c.name,
      categoryId: c.categoryId,
      price: c.price,
      quantity: c.quantity,
      notes: c.notes,
    }));
    return computeOrderTotals(asOrderItems, 0);
  }, [cart]);

  const handleSubmitOrder = () => {
    if (!selectedTable || cart.length === 0) return;

    if (activeOrderForTable) {
      appendItemsToOrder(
        activeOrderForTable.id,
        cart.map((c) => ({ menuItemId: c.menuItemId, quantity: c.quantity, notes: c.notes || undefined }))
      );
    } else {
      createOrder({
        tableId: selectedTable.id,
        guestName: guestName || selectedTable.guestName,
        waiterId: selectedWaiterId,
        source: 'waiter',
        items: cart.map((c) => ({
          menuItemId: c.menuItemId,
          quantity: c.quantity,
          notes: c.notes || undefined,
        })),
      });
    }
    setCart([]);
    setGuestName('');
  };

  const activeFloorOrders = state.orders.filter((o) => o.status !== 'paid');

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left: Table Selector + Menu Picker + Active Floor Tickets */}
      <div className="xl:col-span-8 space-y-6">
        {/* Table Selection Strip */}
        <div className="bg-white border border-[#E8E2D8] rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="font-display text-base font-bold text-[#1C1917]">
                1. Select Dining Table
              </h2>
              <p className="text-xs text-[#78716C]">
                Pick an open table for a new party or an occupied table to add courses
              </p>
            </div>
            <div className="text-xs text-[#78716C] tabular-nums">
              {state.tables.filter((t) => t.status === 'available').length} available ·{' '}
              {state.tables.filter((t) => t.status === 'occupied').length} occupied
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {state.tables.map((tbl) => {
              const isSelected = tbl.id === selectedTableId;
              const hasOpenOrder = state.orders.some(
                (o) => o.tableId === tbl.id && o.status !== 'paid'
              );
              const statusColor =
                tbl.status === 'occupied'
                  ? 'text-[#D8553B]'
                  : tbl.status === 'available'
                  ? 'text-[#15803D]'
                  : tbl.status === 'reserved'
                  ? 'text-[#B45309]'
                  : 'text-[#78716C]';

              return (
                <button
                  key={tbl.id}
                  type="button"
                  onClick={() => setSelectedTableId(tbl.id)}
                  className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#EA6A50] bg-[#FFF3F0]'
                      : 'border-[#E8E2D8] bg-[#FAF8F5]/60 hover:border-[#D6CFC5]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-display text-sm font-bold text-[#1C1917]">
                      {tbl.number}
                    </span>
                    <span className="text-[10px] font-mono text-[#78716C] tabular-nums">
                      {tbl.capacity}p
                    </span>
                  </div>
                  <div className={`text-[11px] font-medium capitalize mt-1 ${statusColor}`}>
                    {tbl.status}
                  </div>
                  <div className="text-[10px] text-[#78716C] truncate mt-0.5">
                    {hasOpenOrder ? 'Active tab' : tbl.zone}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Menu Picker */}
        <div className="bg-white border border-[#E8E2D8] rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-base font-bold text-[#1C1917]">
              2. Build Course Items
            </h2>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search dishes..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#E8E2D8] bg-[#FAF8F5] focus:bg-white focus:outline-none focus:border-[#EA6A50]"
              />
            </div>
          </div>

          {/* Category + Dietary Filters */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  categoryFilter === 'all'
                    ? 'bg-[#1C1917] text-white'
                    : 'bg-[#F4F0EA] text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                All Categories
              </button>
              {state.categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    categoryFilter === cat.id
                      ? 'bg-[#1C1917] text-white'
                      : 'bg-[#F4F0EA] text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-0.5 bg-[#F4F0EA] rounded-lg">
              {(['all', 'veg', 'non-veg', 'vegan'] as const).map((diet) => (
                <button
                  key={diet}
                  type="button"
                  onClick={() => setDietaryFilter(diet)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium capitalize whitespace-nowrap cursor-pointer ${
                    dietaryFilter === diet
                      ? 'bg-white text-[#1C1917] shadow-sm'
                      : 'text-[#57534E]'
                  }`}
                >
                  {diet === 'all' ? 'All' : diet}
                </button>
              ))}
            </div>
          </div>

          {/* Dish Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredMenu.map((item) => {
              const inCart = cart.find((c) => c.menuItemId === item.id);
              const outOfStock = !item.available || item.stock <= 0;

              return (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-xl border flex flex-col justify-between gap-3 transition-colors ${
                    outOfStock
                      ? 'border-[#E8E2D8] bg-[#FAF8F5] opacity-65'
                      : 'border-[#E8E2D8] bg-white hover:border-[#DFD8CE]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#1C1917] leading-snug">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-[#78716C] mt-0.5">
                        {item.dietary.toUpperCase()} · {item.prepMinutes} min ·{' '}
                        <span className={item.stock <= item.lowStockThreshold ? 'text-[#B45309] font-medium' : ''}>
                          {item.stock} left
                        </span>
                      </div>
                    </div>
                    <div className="font-mono text-sm font-bold text-[#1C1917] tabular-nums shrink-0">
                      {formatCurrency(item.price)}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F4F0EA]">
                    <span className="text-[11px] text-[#78716C] truncate">{item.description}</span>
                    {outOfStock ? (
                      <span className="text-[11px] font-semibold text-[#DC2626] shrink-0">
                        Out of Stock
                      </span>
                    ) : inCart ? (
                      <div className="inline-flex items-center gap-1.5 bg-[#FFF3F0] border border-[#FBC5B8] rounded-lg px-1.5 py-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.id, -1)}
                          className="p-1 text-[#D8553B] hover:text-[#B6422C] cursor-pointer"
                          aria-label={`Decrease ${item.name}`}
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-mono text-xs font-bold text-[#1C1917] w-4 text-center tabular-nums">
                          {inCart.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.id, 1)}
                          className="p-1 text-[#D8553B] hover:text-[#B6422C] cursor-pointer"
                          aria-label={`Increase ${item.name}`}
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => addToCart(item.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#EA6A50] hover:bg-[#D8553B] text-white text-xs font-semibold shrink-0 cursor-pointer transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Active Floor Tickets */}
        <div className="bg-white border border-[#E8E2D8] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <ChefHat className="w-4 h-4 text-[#EA6A50]" />
              <h2 className="font-display text-base font-bold text-[#1C1917]">
                Active Floor & Kitchen Tickets ({activeFloorOrders.length})
              </h2>
            </div>
          </div>

          {activeFloorOrders.length === 0 ? (
            <p className="text-sm text-[#78716C] py-6 text-center">
              No active open orders right now. Select a table above to create one.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {activeFloorOrders.map((ord) => {
                const next = getNextOrderStatus(ord.status);
                return (
                  <div
                    key={ord.id}
                    className="p-4 rounded-xl border border-[#E8E2D8] bg-[#FAF8F5]/60 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#1C1917]">
                          {ord.tableNumber} · {ord.orderNumber}
                        </span>
                        <span className="text-xs font-semibold text-[#D8553B]">
                          {getOrderStatusLabel(ord.status)}
                        </span>
                      </div>
                      <div className="text-xs text-[#78716C] mt-0.5">
                        {ord.guestName} · {ord.waiterName} · {formatRelativeTime(ord.createdAt)}
                      </div>
                      <ul className="mt-2.5 space-y-1 text-xs text-[#57534E]">
                        {ord.items.map((it) => (
                          <li key={it.id} className="flex justify-between gap-2">
                            <span className="truncate">
                              {it.quantity}× {it.name}
                            </span>
                            <span className="font-mono tabular-nums shrink-0">
                              {formatCurrency(it.price * it.quantity)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-2.5 border-t border-[#E8E2D8] flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-bold text-[#1C1917] tabular-nums">
                        {formatCurrency(ord.total)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {next && (
                          <button
                            type="button"
                            onClick={() => updateOrderStatus(ord.id, next)}
                            className="px-2.5 py-1.5 rounded-lg border border-[#E8E2D8] bg-white hover:border-[#EA6A50] text-xs font-medium text-[#1C1917] cursor-pointer"
                          >
                            {getOrderStatusLabel(next)}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openBillingModal(ord.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EA6A50] hover:bg-[#D8553B] text-white text-xs font-semibold cursor-pointer"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          Bill
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Sticky Order Ticket Composer */}
      <aside className="xl:col-span-4 bg-white border border-[#E8E2D8] rounded-2xl p-5 xl:sticky xl:top-20 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#E8E2D8]">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-[#EA6A50]" />
            <h2 className="font-display text-base font-bold text-[#1C1917]">
              {activeOrderForTable
                ? `Append to ${activeOrderForTable.orderNumber}`
                : `New Ticket · ${selectedTable?.number || 'Table'}`}
            </h2>
          </div>
          {cart.length > 0 && (
            <button
              type="button"
              onClick={() => setCart([])}
              className="text-xs text-[#78716C] hover:text-[#DC2626] flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          )}
        </div>

        {/* Guest & Waiter Context */}
        {!activeOrderForTable ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[#57534E] mb-1">
                Guest / Party Name
              </label>
              <input
                type="text"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder={selectedTable?.guestName || 'Walk-in Guest'}
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#E8E2D8] bg-[#FAF8F5] focus:bg-white focus:outline-none focus:border-[#EA6A50]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#57534E] mb-1">
                Assigned Waiter
              </label>
              <select
                value={selectedWaiterId}
                onChange={(e) => setSelectedWaiterId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#E8E2D8] bg-[#FAF8F5] focus:bg-white focus:outline-none focus:border-[#EA6A50]"
              >
                {waiters.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.role})
                  </option>
                ))}
              </select>
            </div>
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-[#FFF3F0] border border-[#FBC5B8] text-xs text-[#1C1917] flex items-center justify-between gap-2">
            <div>
              <div className="font-semibold">
                {activeOrderForTable.guestName} · {activeOrderForTable.items.length} existing items
              </div>
              <div className="text-[11px] text-[#57534E]">
                Current total: {formatCurrency(activeOrderForTable.total)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => openBillingModal(activeOrderForTable.id)}
              className="px-2.5 py-1.5 rounded-lg bg-white border border-[#FBC5B8] text-[#D8553B] font-semibold hover:bg-[#FFE3DC] cursor-pointer whitespace-nowrap"
            >
              Settle Tab
            </button>
          </div>
        )}

        {/* Draft Cart Items */}
        {cart.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-[#E8E2D8] rounded-xl space-y-1.5">
            <CheckCircle2 className="w-6 h-6 text-[#D6CFC5] mx-auto" />
            <div className="text-xs font-medium text-[#57534E]">Ticket is empty</div>
            <p className="text-[11px] text-[#78716C]">
              Tap &quot;+ Add&quot; on any dish to build this order.
            </p>
          </div>
        ) : (
          <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div
                key={item.menuItemId}
                className="p-3 rounded-xl border border-[#E8E2D8] bg-[#FAF8F5]/50 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#1C1917] truncate">
                      {item.name}
                    </div>
                    <div className="text-[11px] text-[#78716C] font-mono tabular-nums">
                      {formatCurrency(item.price)} × {item.quantity} ={' '}
                      {formatCurrency(item.price * item.quantity)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.menuItemId, -1)}
                      className="w-6 h-6 rounded-md border border-[#E8E2D8] bg-white flex items-center justify-center text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-5 text-center font-mono text-xs font-bold tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.menuItemId, 1)}
                      className="w-6 h-6 rounded-md border border-[#E8E2D8] bg-white flex items-center justify-center text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={item.notes}
                  onChange={(e) => updateCartNotes(item.menuItemId, e.target.value)}
                  placeholder="Kitchen note (e.g., extra crisp, no nuts)..."
                  className="w-full px-2.5 py-1 text-[11px] rounded-lg border border-[#E8E2D8] bg-white focus:outline-none focus:border-[#EA6A50]"
                />
              </div>
            ))}
          </div>
        )}

        {/* Totals & Submit */}
        <div className="pt-3 border-t border-[#E8E2D8] space-y-2 text-xs">
          <div className="flex justify-between text-[#57534E]">
            <span>Subtotal</span>
            <span className="font-mono tabular-nums">{formatCurrency(cartTotals.subtotal)}</span>
          </div>
          <div className="flex justify-between text-[#57534E]">
            <span>Service Charge (5%) + GST (5%)</span>
            <span className="font-mono tabular-nums">
              {formatCurrency(cartTotals.serviceCharge + cartTotals.tax)}
            </span>
          </div>
          <div className="flex justify-between text-sm font-bold text-[#1C1917] pt-1">
            <span>Estimated Total</span>
            <span className="font-mono tabular-nums">{formatCurrency(cartTotals.total)}</span>
          </div>

          <button
            type="button"
            disabled={cart.length === 0 || !selectedTable}
            onClick={handleSubmitOrder}
            className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#EA6A50] hover:bg-[#D8553B] disabled:bg-[#E8E2D8] disabled:text-[#78716C] text-white text-sm font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <Send className="w-4 h-4" />
            {activeOrderForTable ? 'Add Items to Kitchen Ticket' : 'Fire Order to Kitchen'}
          </button>
        </div>
      </aside>
    </div>
  );
}
