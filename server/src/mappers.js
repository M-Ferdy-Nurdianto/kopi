const toBool = (value) => value === 1 || value === true || value === '1';

export function publicUser(row) {
  return {
    id: row.id,
    name: row.name,
    username: row.username,
    role: row.role,
    isActive: toBool(row.is_active),
    createdAt: row.created_at,
  };
}

export function menu(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    price: Number(row.price),
    imageUrl: row.image_url || null,
    isAvailable: toBool(row.is_available),
    isBestSeller: toBool(row.is_best_seller),
    createdAt: row.created_at,
  };
}

export function orderItem(row) {
  return {
    id: row.id,
    orderId: row.order_id,
    menuId: row.menu_id ?? null,
    menuName: row.menu_name_snapshot,
    price: Number(row.price_snapshot),
    quantity: Number(row.quantity),
    subtotal: Number(row.subtotal),
  };
}

export function order(row, items = []) {
  return {
    id: row.id,
    invoiceNumber: row.invoice_number,
    baristaId: row.barista_id,
    baristaName: row.barista_name ?? null,
    paymentMethod: row.payment_method,
    totalAmount: Number(row.total_amount),
    cashReceived: row.cash_received === null ? null : Number(row.cash_received),
    changeAmount: row.change_amount === null ? null : Number(row.change_amount),
    status: row.status,
    voidReason: row.void_reason ?? null,
    createdAt: row.created_at,
    items,
  };
}

export function storeSettings(row) {
  if (!row) return null;
  let locations = [];
  try {
    locations = JSON.parse(row.locations_json || '[]');
  } catch {
    locations = [];
  }
  return {
    whatsappNumber: row.whatsapp_number,
    openingHours: row.opening_hours || '',
    locations: Array.isArray(locations) ? locations : [],
    updatedAt: row.updated_at,
  };
}
