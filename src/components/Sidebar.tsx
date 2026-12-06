import React, { useState } from 'react';
import {
  BarChart3,
  ChefHat,
  ClipboardList,
  ConciergeBell,
  LayoutDashboard,
  QrCode,
  RotateCcw,
  Users,
  UtensilsCrossed,
  Armchair,
  X,
} from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { NavView } from '../types/restaurant';

interface NavSection {
  title: string;
  items: Array<{ id: NavView; label: string; icon: React.ComponentType<{ className?: string }> }>;
}

const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Dashboards',
    items: [
      { id: 'admin', label: 'Admin Overview', icon: LayoutDashboard },
      { id: 'waiter', label: 'Waiter Station', icon: ConciergeBell },
      { id: 'reception', label: 'Reception Desk', icon: Armchair },
    ],
  },
  {
    title: 'Operations',
    items: [
      { id: 'orders', label: 'Orders & Billing', icon: ClipboardList },
      { id: 'tables', label: 'Tables & Floor', icon: UtensilsCrossed },
      { id: 'menu', label: 'Menu & Inventory', icon: ChefHat },
    ],
  },
  {
    title: 'Guest & Insights',
    items: [
      { id: 'qr-menu', label: 'QR Table Menu', icon: QrCode },
      { id: 'staff', label: 'Staff Roster', icon: Users },
      { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
];

export function Sidebar({
  mobileOpen,
  onCloseMobile,
}: {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const { state, activeView, setActiveView, resetDemoData } = useDemo();
  const [confirmReset, setConfirmReset] = useState(false);

  const activeOrderCount = state.orders.filter((o) => o.status !== 'paid').length;

  const handleSelect = (view: NavView) => {
    setActiveView(view);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="h-full flex flex-col bg-white border-r border-[#E8E2D8] w-[252px]">
      {/* Brand Lockup */}
      <div className="px-5 py-5 border-b border-[#E8E2D8] flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#EA6A50] text-white flex items-center justify-center shrink-0">
            <UtensilsCrossed className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="font-display font-bold text-sm text-[#1C1917] truncate">
              {state.restaurantName}
            </div>
            <div className="text-[11px] text-[#78716C] truncate">
              Restaurant Desk · Public Demo
            </div>
          </div>
        </div>
        <button
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-[#78716C] hover:bg-[#FAF8F5]"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Main navigation">
        {NAV_SECTIONS.map((section) => (
          <div key={section.title}>
            <div className="px-3 mb-1.5 text-[11px] font-medium text-[#78716C]">
              {section.title}
            </div>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-[#FFF3F0] text-[#D8553B] font-semibold'
                        : 'text-[#57534E] hover:bg-[#FAF8F5] hover:text-[#1C1917]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-[#EA6A50]' : 'text-[#78716C]'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.id === 'orders' && activeOrderCount > 0 && (
                      <span className="text-[11px] font-mono tabular-nums text-[#D8553B]">
                        {activeOrderCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Demo Controls */}
      <div className="p-4 border-t border-[#E8E2D8] bg-[#FAF8F5]/70 space-y-2">
        <p className="text-[11px] text-[#78716C] leading-relaxed">
          Interactive portfolio sandbox. All data stays in your browser.
        </p>
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#E8E2D8] bg-white hover:border-[#EA6A50] text-xs font-medium text-[#57534E] hover:text-[#1C1917] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Demo Data
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                resetDemoData();
                setConfirmReset(false);
              }}
              className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#EA6A50] text-white text-xs font-semibold hover:bg-[#D8553B] transition-colors cursor-pointer"
            >
              Confirm
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#E8E2D8] bg-white text-xs font-medium text-[#57534E] hover:text-[#1C1917] transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/30"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-50 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
