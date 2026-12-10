export type Role = 'admin' | 'barista';
export type PaymentMethod = 'cash' | 'qris';
export type OrderStatus = 'success' | 'void';

export interface User {
  id: string;
  name: string;
  username: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
}

export interface Menu {
  id: string;
  name: string;
  category: string;
  price: number;
  imageUrl: string | null;
  isAvailable: boolean;
  isBestSeller: boolean;
  createdAt: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  menuId: string | null;
  menuName: string;
  price: number;
  quantity: number;
  subtotal: number;
}

export interface Order {
  id: string;
  invoiceNumber: string;
  baristaId: string;
  baristaName: string | null;
  paymentMethod: PaymentMethod;
  totalAmount: number;
  cashReceived: number | null;
  changeAmount: number | null;
  status: OrderStatus;
  voidReason: string | null;
  createdAt: string;
  createdAtLabel?: string;
  items: OrderItem[];
}

export interface StoreLocation {
  name: string;
  address: string;
  hours: string;
}

export interface StoreSettings {
  whatsappNumber: string;
  openingHours: string;
  locations: StoreLocation[];
  updatedAt: string;
}

export interface PublicHome {
  menus: Menu[];
  categories: string[];
  settings: StoreSettings | null;
}

export interface DailyStats {
  successCount: number;
  voidCount: number;
  cups: number;
  cash: number;
  qris: number;
  revenue: number;
  voidAmount: number;
  cashOrders: number;
  qrisOrders: number;
}

export interface TrendPoint {
  date: string;
  revenue: number;
  cups: number;
  orders: number;
  voids: number;
}

export interface BaristaPerformance {
  baristaId: string;
  name: string;
  orders: number;
  cups: number;
  cash: number;
  qris: number;
  revenue: number;
  voids: number;
}

export interface MenuPerformance {
  menuId: string | null;
  name: string;
  category: string;
  cups: number;
  revenue: number;
  revenueShare: number;
  cupShare: number;
}

export interface TodayPayload {
  date: string;
  timezone: string;
  stats: DailyStats;
  orders: Order[];
}

export interface AdminOverview {
  range: { from: string; to: string };
  summary: DailyStats;
  trend: TrendPoint[];
  perBarista: BaristaPerformance[];
  topMenus: MenuPerformance[];
  recent: Order[];
}

export interface BaristaAccount extends User {
  today: { orders: number; cups: number; revenue: number };
}

export interface ReportMeta {
  from: string;
  to: string;
  periodLabel: string;
  baristaId: string | null;
  baristaName: string | null;
  paymentMethod: string | null;
  paymentLabel: string;
  printedAt: string;
}

export interface ReportData {
  summary: DailyStats;
  perBarista: BaristaPerformance[];
  perMenu: MenuPerformance[];
  trend: TrendPoint[];
  orders: Order[];
  meta: ReportMeta;
}

export interface PaginatedOrders {
  total: number;
  orders: Order[];
}
