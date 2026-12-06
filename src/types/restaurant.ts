export type NavView =
  | 'admin'
  | 'waiter'
  | 'reception'
  | 'orders'
  | 'menu'
  | 'tables'
  | 'qr-menu'
  | 'staff'
  | 'analytics';

export type DietaryType = 'veg' | 'non-veg' | 'vegan';

export interface Category {
  id: string;
  name: string;
  description: string;
  sortOrder: number;
  accentHex: string;
}

export interface MenuItem {
  id: string;
  name: string;
  categoryId: string;
  price: number;
  description: string;
  dietary: DietaryType;
  prepMinutes: number;
  available: boolean;
  stock: number;
  lowStockThreshold: number;
  popular?: boolean;
  image?: string;
}

export type TableStatus = 'available' | 'occupied' | 'reserved' | 'cleaning';
export type TableZone = 'Main Hall' | 'Terrace Patio' | 'Private Lounge';

export interface RestaurantTable {
  id: string;
  number: string;
  capacity: number;
  zone: TableZone;
  status: TableStatus;
  guestName?: string;
  partySize?: number;
  seatedAt?: string;
  assignedWaiterId?: string;
  reservationTime?: string;
}

export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'served' | 'paid';
export type PaymentMethod = 'cash' | 'upi' | 'card' | null;
export type OrderSource = 'waiter' | 'qr' | 'reception';

export interface OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  categoryId: string;
  price: number;
  quantity: number;
  notes?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  tableId: string;
  tableNumber: string;
  guestName: string;
  waiterId: string;
  waiterName: string;
  source: OrderSource;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  serviceCharge: number;
  discount: number;
  total: number;
  paymentMethod: PaymentMethod;
  cashTendered?: number;
  upiRef?: string;
  createdAt: string;
  updatedAt: string;
  paidAt?: string;
}

export type StaffRole =
  | 'Manager'
  | 'Senior Waiter'
  | 'Waiter'
  | 'Head Chef'
  | 'Sous Chef'
  | 'Receptionist';

export type ShiftStatus = 'on-duty' | 'on-break' | 'off-shift';

export interface StaffMember {
  id: string;
  name: string;
  role: StaffRole;
  shiftStatus: ShiftStatus;
  shiftTime: string;
  assignedZone: string;
  phone: string;
  ordersServedToday: number;
  avatarInitials: string;
  accentColor: string;
}

export interface WaitlistEntry {
  id: string;
  guestName: string;
  partySize: number;
  phone: string;
  requestedZone: TableZone | 'Any';
  status: 'waiting' | 'seated' | 'cancelled';
  arrivedAt: string;
  notes?: string;
}

export interface HistoricalDayRevenue {
  day: string;
  dateLabel: string;
  revenue: number;
  orders: number;
  cashTotal: number;
  upiTotal: number;
  cardTotal: number;
}

export interface ToastMessage {
  id: string;
  title: string;
  detail?: string;
  variant: 'success' | 'info' | 'warning';
}

export interface RestaurantDemoState {
  restaurantName: string;
  branchLabel: string;
  upiId: string;
  categories: Category[];
  menuItems: MenuItem[];
  tables: RestaurantTable[];
  orders: Order[];
  staff: StaffMember[];
  waitlist: WaitlistEntry[];
  historicalDays: HistoricalDayRevenue[];
}
