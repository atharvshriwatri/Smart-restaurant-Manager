import React, { createContext, useContext, useEffect, useState } from 'react';
import { computeOrderTotals, INITIAL_DEMO_STATE } from '../data/seedData';
import {
  Category,
  MenuItem,
  NavView,
  Order,
  OrderItem,
  OrderSource,
  OrderStatus,
  PaymentMethod,
  RestaurantDemoState,
  RestaurantTable,
  ShiftStatus,
  StaffMember,
  TableStatus,
  TableZone,
  ToastMessage,
  WaitlistEntry,
} from '../types/restaurant';

const STORAGE_KEY = 'restaurant_desk_public_demo_v1';

interface CreateOrderInput {
  tableId: string;
  guestName?: string;
  waiterId?: string;
  source: OrderSource;
  items: Array<{ menuItemId: string; quantity: number; notes?: string }>;
  discount?: number;
}

interface PaymentInput {
  method: Exclude<PaymentMethod, null>;
  cashTendered?: number;
  upiRef?: string;
  discount?: number;
  releaseTableTo?: TableStatus;
}

interface DemoContextValue {
  state: RestaurantDemoState;
  activeView: NavView;
  setActiveView: (view: NavView) => void;
  billingOrderId: string | null;
  openBillingModal: (orderId: string) => void;
  closeBillingModal: () => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (title: string, detail?: string, variant?: ToastMessage['variant']) => void;
  // Orders
  createOrder: (input: CreateOrderInput) => Order | null;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  appendItemsToOrder: (
    orderId: string,
    items: Array<{ menuItemId: string; quantity: number; notes?: string }>
  ) => void;
  processPayment: (orderId: string, payment: PaymentInput) => void;
  // Menu & Categories & Inventory
  addMenuItem: (item: Omit<MenuItem, 'id'>) => void;
  updateMenuItem: (id: string, patch: Partial<MenuItem>) => void;
  deleteMenuItem: (id: string) => void;
  adjustStock: (id: string, delta: number) => void;
  restockLowItems: () => void;
  addCategory: (cat: Omit<Category, 'id' | 'sortOrder'>) => void;
  deleteCategory: (id: string) => void;
  // Tables
  addTable: (table: Omit<RestaurantTable, 'id'>) => void;
  updateTable: (id: string, patch: Partial<RestaurantTable>) => void;
  deleteTable: (id: string) => void;
  seatGuests: (tableId: string, guestName: string, partySize: number, waiterId?: string) => void;
  setTableStatus: (tableId: string, status: TableStatus) => void;
  // Staff
  addStaff: (member: Omit<StaffMember, 'id' | 'ordersServedToday' | 'avatarInitials'>) => void;
  updateStaff: (id: string, patch: Partial<StaffMember>) => void;
  deleteStaff: (id: string) => void;
  cycleStaffShift: (id: string) => void;
  // Waitlist
  addWaitlistEntry: (entry: Omit<WaitlistEntry, 'id' | 'status' | 'arrivedAt'>) => void;
  seatWaitlistEntry: (entryId: string, tableId: string) => void;
  cancelWaitlistEntry: (entryId: string) => void;
  // Demo reset
  resetDemoData: () => void;
}

const DemoContext = createContext<DemoContextValue | null>(null);

function loadInitialState(): RestaurantDemoState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_DEMO_STATE;
    const parsed = JSON.parse(raw) as RestaurantDemoState;
    if (!parsed || !Array.isArray(parsed.orders) || !Array.isArray(parsed.menuItems)) {
      return INITIAL_DEMO_STATE;
    }
    return parsed;
  } catch {
    return INITIAL_DEMO_STATE;
  }
}

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<RestaurantDemoState>(loadInitialState);
  const [activeView, setActiveView] = useState<NavView>('admin');
  const [billingOrderId, setBillingOrderId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in restricted browsing modes
    }
  }, [state]);

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const pushToast = (
    title: string,
    detail?: string,
    variant: ToastMessage['variant'] = 'success'
  ) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, title, detail, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  const openBillingModal = (orderId: string) => setBillingOrderId(orderId);
  const closeBillingModal = () => setBillingOrderId(null);

  const createOrder = (input: CreateOrderInput): Order | null => {
    const table = state.tables.find((t) => t.id === input.tableId);
    if (!table || input.items.length === 0) return null;

    const resolvedItems: OrderItem[] = [];
    for (const req of input.items) {
      const menuItem = state.menuItems.find((m) => m.id === req.menuItemId);
      if (!menuItem || req.quantity <= 0) continue;
      resolvedItems.push({
        id: `oi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        menuItemId: menuItem.id,
        name: menuItem.name,
        categoryId: menuItem.categoryId,
        price: menuItem.price,
        quantity: req.quantity,
        notes: req.notes,
      });
    }

    if (resolvedItems.length === 0) return null;

    const waiter =
      state.staff.find((s) => s.id === (input.waiterId || table.assignedWaiterId)) ||
      state.staff.find((s) => s.role === 'Senior Waiter' || s.role === 'Waiter') ||
      state.staff[0];

    const nextSeq = 2401 + state.orders.length;
    const now = new Date().toISOString();
    const totals = computeOrderTotals(resolvedItems, input.discount || 0);

    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      orderNumber: `ORD-${nextSeq}`,
      tableId: table.id,
      tableNumber: table.number,
      guestName: input.guestName?.trim() || table.guestName || `Table ${table.number} Guest`,
      waiterId: waiter.id,
      waiterName: waiter.name,
      source: input.source,
      status: 'pending',
      items: resolvedItems,
      ...totals,
      paymentMethod: null,
      createdAt: now,
      updatedAt: now,
    };

    setState((prev) => {
      const qtyByItemId = new Map<string, number>();
      resolvedItems.forEach((item) => {
        qtyByItemId.set(item.menuItemId, (qtyByItemId.get(item.menuItemId) || 0) + item.quantity);
      });

      const updatedMenu = prev.menuItems.map((m) => {
        const deducted = qtyByItemId.get(m.id);
        if (!deducted) return m;
        const nextStock = Math.max(0, m.stock - deducted);
        return {
          ...m,
          stock: nextStock,
          available: nextStock > 0 ? m.available : false,
        };
      });

      const updatedTables = prev.tables.map((t) =>
        t.id === table.id
          ? {
              ...t,
              status: 'occupied' as TableStatus,
              guestName: t.guestName || newOrder.guestName,
              partySize: t.partySize || Math.min(2, t.capacity),
              seatedAt: t.seatedAt || now,
              assignedWaiterId: t.assignedWaiterId || waiter.id,
            }
          : t
      );

      const updatedStaff = prev.staff.map((s) =>
        s.id === waiter.id ? { ...s, ordersServedToday: s.ordersServedToday + 1 } : s
      );

      return {
        ...prev,
        menuItems: updatedMenu,
        tables: updatedTables,
        staff: updatedStaff,
        orders: [newOrder, ...prev.orders],
      };
    });

    pushToast(
      `Order ${newOrder.orderNumber} placed`,
      `${table.number} · ${resolvedItems.reduce((a, b) => a + b.quantity, 0)} items · Stock updated`
    );

    return newOrder;
  };

  const appendItemsToOrder = (
    orderId: string,
    items: Array<{ menuItemId: string; quantity: number; notes?: string }>
  ) => {
    if (items.length === 0) return;

    setState((prev) => {
      const qtyByItemId = new Map<string, number>();
      const addedOrderItems: OrderItem[] = [];

      items.forEach((req) => {
        const menuItem = prev.menuItems.find((m) => m.id === req.menuItemId);
        if (!menuItem || req.quantity <= 0) return;
        qtyByItemId.set(menuItem.id, (qtyByItemId.get(menuItem.id) || 0) + req.quantity);
        addedOrderItems.push({
          id: `oi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          menuItemId: menuItem.id,
          name: menuItem.name,
          categoryId: menuItem.categoryId,
          price: menuItem.price,
          quantity: req.quantity,
          notes: req.notes,
        });
      });

      if (addedOrderItems.length === 0) return prev;

      const updatedOrders = prev.orders.map((ord) => {
        if (ord.id !== orderId) return ord;
        const mergedItems = [...ord.items, ...addedOrderItems];
        const totals = computeOrderTotals(mergedItems, ord.discount);
        return {
          ...ord,
          items: mergedItems,
          ...totals,
          status: ord.status === 'served' ? ('preparing' as OrderStatus) : ord.status,
          updatedAt: new Date().toISOString(),
        };
      });

      const updatedMenu = prev.menuItems.map((m) => {
        const deducted = qtyByItemId.get(m.id);
        if (!deducted) return m;
        const nextStock = Math.max(0, m.stock - deducted);
        return {
          ...m,
          stock: nextStock,
          available: nextStock > 0 ? m.available : false,
        };
      });

      return { ...prev, orders: updatedOrders, menuItems: updatedMenu };
    });

    pushToast('Order updated', 'Additional items sent to kitchen and stock deducted.');
  };

  const updateOrderStatus = (orderId: string, status: OrderStatus) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((ord) =>
        ord.id === orderId ? { ...ord, status, updatedAt: new Date().toISOString() } : ord
      ),
    }));
    pushToast('Order status updated', `Marked as ${status}`);
  };

  const processPayment = (orderId: string, payment: PaymentInput) => {
    const now = new Date().toISOString();
    let paidOrderNum = '';

    setState((prev) => {
      const targetOrder = prev.orders.find((o) => o.id === orderId);
      if (!targetOrder) return prev;
      paidOrderNum = targetOrder.orderNumber;

      const discount = payment.discount ?? targetOrder.discount;
      const totals = computeOrderTotals(targetOrder.items, discount);

      const updatedOrders = prev.orders.map((ord) =>
        ord.id === orderId
          ? {
              ...ord,
              ...totals,
              status: 'paid' as OrderStatus,
              paymentMethod: payment.method,
              cashTendered: payment.cashTendered,
              upiRef: payment.upiRef,
              paidAt: now,
              updatedAt: now,
            }
          : ord
      );

      // Check if any other unpaid orders remain on the same table
      const otherActiveOnTable = updatedOrders.some(
        (o) => o.tableId === targetOrder.tableId && o.id !== orderId && o.status !== 'paid'
      );

      const updatedTables = prev.tables.map((t) => {
        if (t.id !== targetOrder.tableId || otherActiveOnTable) return t;
        const nextStatus = payment.releaseTableTo || 'cleaning';
        return {
          ...t,
          status: nextStatus,
          guestName: undefined,
          partySize: undefined,
          seatedAt: undefined,
          assignedWaiterId: undefined,
        };
      });

      return { ...prev, orders: updatedOrders, tables: updatedTables };
    });

    pushToast(
      `Payment settled · ${paidOrderNum}`,
      `${payment.method.toUpperCase()} payment recorded and analytics updated.`
    );
  };

  const addMenuItem = (item: Omit<MenuItem, 'id'>) => {
    const newItem: MenuItem = {
      ...item,
      id: `item-${Date.now()}`,
    };
    setState((prev) => ({ ...prev, menuItems: [newItem, ...prev.menuItems] }));
    pushToast('Menu item added', newItem.name);
  };

  const updateMenuItem = (id: string, patch: Partial<MenuItem>) => {
    setState((prev) => ({
      ...prev,
      menuItems: prev.menuItems.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));
  };

  const deleteMenuItem = (id: string) => {
    setState((prev) => ({
      ...prev,
      menuItems: prev.menuItems.filter((m) => m.id !== id),
    }));
    pushToast('Menu item removed', undefined, 'info');
  };

  const adjustStock = (id: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      menuItems: prev.menuItems.map((m) => {
        if (m.id !== id) return m;
        const nextStock = Math.max(0, m.stock + delta);
        return {
          ...m,
          stock: nextStock,
          available: nextStock === 0 ? false : delta > 0 && m.stock === 0 ? true : m.available,
        };
      }),
    }));
  };

  const restockLowItems = () => {
    setState((prev) => ({
      ...prev,
      menuItems: prev.menuItems.map((m) =>
        m.stock <= m.lowStockThreshold ? { ...m, stock: m.stock + 15, available: true } : m
      ),
    }));
    pushToast('Inventory replenished', 'All low-stock dishes restocked (+15 units).');
  };

  const addCategory = (cat: Omit<Category, 'id' | 'sortOrder'>) => {
    const newCat: Category = {
      ...cat,
      id: `cat-${Date.now()}`,
      sortOrder: state.categories.length + 1,
    };
    setState((prev) => ({ ...prev, categories: [...prev.categories, newCat] }));
    pushToast('Category created', newCat.name);
  };

  const deleteCategory = (id: string) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== id),
    }));
    pushToast('Category removed', undefined, 'info');
  };

  const addTable = (table: Omit<RestaurantTable, 'id'>) => {
    const newTable: RestaurantTable = {
      ...table,
      id: `tbl-${Date.now()}`,
    };
    setState((prev) => ({ ...prev, tables: [...prev.tables, newTable] }));
    pushToast('Table added', `${newTable.number} (${newTable.zone})`);
  };

  const updateTable = (id: string, patch: Partial<RestaurantTable>) => {
    setState((prev) => ({
      ...prev,
      tables: prev.tables.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  };

  const deleteTable = (id: string) => {
    setState((prev) => ({
      ...prev,
      tables: prev.tables.filter((t) => t.id !== id),
    }));
    pushToast('Table removed', undefined, 'info');
  };

  const seatGuests = (tableId: string, guestName: string, partySize: number, waiterId?: string) => {
    const fallbackWaiter =
      state.staff.find((s) => s.id === waiterId) ||
      state.staff.find((s) => s.shiftStatus === 'on-duty' && (s.role === 'Waiter' || s.role === 'Senior Waiter'));

    setState((prev) => ({
      ...prev,
      tables: prev.tables.map((t) =>
        t.id === tableId
          ? {
              ...t,
              status: 'occupied',
              guestName: guestName.trim() || 'Walk-in Guest',
              partySize,
              seatedAt: new Date().toISOString(),
              assignedWaiterId: fallbackWaiter?.id,
              reservationTime: undefined,
            }
          : t
      ),
    }));
    pushToast('Guests seated', `${guestName || 'Walk-in'} (${partySize} guests)`);
  };

  const setTableStatus = (tableId: string, status: TableStatus) => {
    setState((prev) => ({
      ...prev,
      tables: prev.tables.map((t) =>
        t.id === tableId
          ? {
              ...t,
              status,
              ...(status === 'available' || status === 'cleaning'
                ? {
                    guestName: undefined,
                    partySize: undefined,
                    seatedAt: undefined,
                    assignedWaiterId: undefined,
                    reservationTime: undefined,
                  }
                : {}),
            }
          : t
      ),
    }));
  };

  const addStaff = (member: Omit<StaffMember, 'id' | 'ordersServedToday' | 'avatarInitials'>) => {
    const initials = member.name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((n) => n[0].toUpperCase())
      .join('');
    const newStaff: StaffMember = {
      ...member,
      id: `stf-${Date.now()}`,
      ordersServedToday: 0,
      avatarInitials: initials || 'ST',
    };
    setState((prev) => ({ ...prev, staff: [...prev.staff, newStaff] }));
    pushToast('Staff record added', `${newStaff.name} · ${newStaff.role}`);
  };

  const updateStaff = (id: string, patch: Partial<StaffMember>) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.map((s) => {
        if (s.id !== id) return s;
        const nextName = patch.name ?? s.name;
        const avatarInitials = nextName
          .split(' ')
          .filter(Boolean)
          .slice(0, 2)
          .map((n) => n[0].toUpperCase())
          .join('');
        return { ...s, ...patch, avatarInitials: avatarInitials || s.avatarInitials };
      }),
    }));
  };

  const deleteStaff = (id: string) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.filter((s) => s.id !== id),
    }));
    pushToast('Staff record removed', undefined, 'info');
  };

  const cycleStaffShift = (id: string) => {
    const order: ShiftStatus[] = ['on-duty', 'on-break', 'off-shift'];
    setState((prev) => ({
      ...prev,
      staff: prev.staff.map((s) => {
        if (s.id !== id) return s;
        const next = order[(order.indexOf(s.shiftStatus) + 1) % order.length];
        return { ...s, shiftStatus: next };
      }),
    }));
  };

  const addWaitlistEntry = (entry: Omit<WaitlistEntry, 'id' | 'status' | 'arrivedAt'>) => {
    const newEntry: WaitlistEntry = {
      ...entry,
      id: `wl-${Date.now()}`,
      status: 'waiting',
      arrivedAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, waitlist: [newEntry, ...prev.waitlist] }));
    pushToast('Added to waitlist', `${newEntry.guestName} · Party of ${newEntry.partySize}`);
  };

  const seatWaitlistEntry = (entryId: string, tableId: string) => {
    const entry = state.waitlist.find((w) => w.id === entryId);
    if (!entry) return;
    seatGuests(tableId, entry.guestName, entry.partySize);
    setState((prev) => ({
      ...prev,
      waitlist: prev.waitlist.map((w) => (w.id === entryId ? { ...w, status: 'seated' } : w)),
    }));
  };

  const cancelWaitlistEntry = (entryId: string) => {
    setState((prev) => ({
      ...prev,
      waitlist: prev.waitlist.map((w) => (w.id === entryId ? { ...w, status: 'cancelled' } : w)),
    }));
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(INITIAL_DEMO_STATE);
    pushToast('Demo data restored', 'Reset to initial restaurant snapshot.', 'info');
  };

  return (
    <DemoContext.Provider
      value={{
        state,
        activeView,
        setActiveView,
        billingOrderId,
        openBillingModal,
        closeBillingModal,
        toasts,
        dismissToast,
        pushToast,
        createOrder,
        updateOrderStatus,
        appendItemsToOrder,
        processPayment,
        addMenuItem,
        updateMenuItem,
        deleteMenuItem,
        adjustStock,
        restockLowItems,
        addCategory,
        deleteCategory,
        addTable,
        updateTable,
        deleteTable,
        seatGuests,
        setTableStatus,
        addStaff,
        updateStaff,
        deleteStaff,
        cycleStaffShift,
        addWaitlistEntry,
        seatWaitlistEntry,
        cancelWaitlistEntry,
        resetDemoData,
      }}
    >
      {children}
    </DemoContext.Provider>
  );
}

export function useDemo() {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error('useDemo must be used inside DemoProvider');
  return ctx;
}
