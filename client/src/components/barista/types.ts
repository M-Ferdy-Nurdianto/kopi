import type { Menu } from '../../types';

export interface CartLine {
  menu: Menu;
  quantity: number;
}

export interface CheckoutPayload {
  paymentMethod: 'cash' | 'qris';
  cashReceived: number | null;
  items: Array<{ menuId: string; quantity: number }>;
}
