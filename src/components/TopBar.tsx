import React from 'react';
import { Menu, Plus } from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { NavView } from '../types/restaurant';

const VIEW_META: Record<NavView, { title: string; subtitle: string }> = {
  admin: {
    title: 'Admin Dashboard',
    subtitle: 'Live revenue, floor occupancy, top categories, and staff summary',
  },
  waiter: {
    title: 'Waiter Station',
    subtitle: 'Take table orders, fire kitchen tickets, and settle active bills',
  },
  reception: {
    title: 'Reception Desk',
    subtitle: 'Manage guest walk-ins, waitlist queue, table readiness, and checkout',
  },
  orders: {
    title: 'Orders & Billing',
    subtitle: 'Track kitchen progress, review itemized bills, and simulate payments',
  },
  tables: {
    title: 'Restaurant Tables',
    subtitle: 'Interactive floor zones, seating capacity, and table status controls',
  },
  menu: {
    title: 'Menu & Inventory',
    subtitle: 'Manage dishes, categories, pricing, availability, and stock levels',
  },
  'qr-menu': {
    title: 'QR Table Menu',
    subtitle: 'Guest self-ordering experience and printable table QR cards',
  },
  staff: {
    title: 'Staff Roster',
    subtitle: 'Manage dining room and kitchen team records and live shift states',
  },
  analytics: {
    title: 'Revenue Analytics',
    subtitle: 'Performance trends, payment splits, category rankings, and CSV export',
  },
};

export function TopBar({ onOpenMobileNav }: { onOpenMobileNav: () => void }) {
  const { activeView, setActiveView } = useDemo();
  const meta = VIEW_META[activeView];

  return (
    <header className="sticky top-0 z-30 bg-[#FAF8F5]/95 backdrop-blur-sm border-b border-[#E8E2D8] px-4 sm:px-7 py-3.5">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileNav}
            className="lg:hidden p-2 rounded-xl border border-[#E8E2D8] bg-white text-[#1C1917] hover:bg-[#F4F0EA]"
            aria-label="Open navigation menu"
          >
            <Menu className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-lg sm:text-xl font-bold text-[#1C1917] truncate">
              {meta.title}
            </h1>
            <p className="text-xs text-[#78716C] truncate hidden sm:block">
              {meta.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {activeView !== 'waiter' && (
            <button
              type="button"
              onClick={() => setActiveView('waiter')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EA6A50] hover:bg-[#D8553B] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              New Table Order
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
