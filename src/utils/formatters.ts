import { Order, OrderStatus } from '../types/restaurant';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ${mins % 60}m ago`;
  return new Date(iso).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getNextOrderStatus(status: OrderStatus): OrderStatus | null {
  switch (status) {
    case 'pending':
      return 'preparing';
    case 'preparing':
      return 'ready';
    case 'ready':
      return 'served';
    default:
      return null;
  }
}

export function getOrderStatusLabel(status: OrderStatus): string {
  switch (status) {
    case 'pending':
      return 'Pending';
    case 'preparing':
      return 'Preparing';
    case 'ready':
      return 'Ready';
    case 'served':
      return 'Served';
    case 'paid':
      return 'Paid';
  }
}

export function exportOrdersCsv(orders: Order[]) {
  const headers = [
    'Order Number',
    'Table',
    'Guest',
    'Waiter',
    'Source',
    'Status',
    'Items Count',
    'Subtotal',
    'Tax',
    'Service Charge',
    'Discount',
    'Total',
    'Payment Method',
    'Created At',
  ];

  const rows = orders.map((o) => [
    o.orderNumber,
    o.tableNumber,
    `"${o.guestName.replace(/"/g, '""')}"`,
    `"${o.waiterName.replace(/"/g, '""')}"`,
    o.source,
    o.status,
    o.items.reduce((acc, i) => acc + i.quantity, 0),
    o.subtotal,
    o.tax,
    o.serviceCharge,
    o.discount,
    o.total,
    o.paymentMethod ?? 'unpaid',
    o.createdAt,
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `restaurant-desk-orders-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
