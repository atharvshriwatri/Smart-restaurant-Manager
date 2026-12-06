/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { BillingModal } from './components/BillingModal';
import { Sidebar } from './components/Sidebar';
import { ToastContainer } from './components/ToastContainer';
import { TopBar } from './components/TopBar';
import { DemoProvider, useDemo } from './context/DemoContext';
import { AdminDashboard } from './views/AdminDashboard';
import { AnalyticsView } from './views/AnalyticsView';
import { MenuInventoryView } from './views/MenuInventoryView';
import { OrdersView } from './views/OrdersView';
import { QrMenuView } from './views/QrMenuView';
import { ReceptionDashboard } from './views/ReceptionDashboard';
import { StaffView } from './views/StaffView';
import { TablesView } from './views/TablesView';
import { WaiterDashboard } from './views/WaiterDashboard';

function WorkspaceShell() {
  const { activeView, billingOrderId } = useDemo();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const renderActiveView = () => {
    switch (activeView) {
      case 'admin':
        return <AdminDashboard />;
      case 'waiter':
        return <WaiterDashboard />;
      case 'reception':
        return <ReceptionDashboard />;
      case 'orders':
        return <OrdersView />;
      case 'tables':
        return <TablesView />;
      case 'menu':
        return <MenuInventoryView />;
      case 'qr-menu':
        return <QrMenuView />;
      case 'staff':
        return <StaffView />;
      case 'analytics':
        return <AnalyticsView />;
      default:
        return <AdminDashboard />;
    }
  };

  return (
    <div className="min-h-screen flex bg-[#FAF8F5] text-[#1C1917]">
      <Sidebar mobileOpen={mobileNavOpen} onCloseMobile={() => setMobileNavOpen(false)} />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar onOpenMobileNav={() => setMobileNavOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1440px] w-full mx-auto">
          {renderActiveView()}
        </main>
      </div>

      <BillingModal key={billingOrderId ?? 'closed'} />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <DemoProvider>
      <WorkspaceShell />
    </DemoProvider>
  );
}
