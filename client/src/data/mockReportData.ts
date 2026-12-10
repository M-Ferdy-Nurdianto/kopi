import type { BaristaAccount, Order, ReportData } from '../types';

export const mockBaristas: BaristaAccount[] = [
  {
    id: 'barista-1',
    name: 'Rizky Pratama',
    username: 'rizky',
    role: 'barista',
    isActive: true,
    createdAt: '2026-01-10T00:00:00Z',
    today: { orders: 58, cups: 74, revenue: 1125000 },
  },
  {
    id: 'barista-2',
    name: 'Dinda Ayu',
    username: 'dinda',
    role: 'barista',
    isActive: true,
    createdAt: '2026-02-15T00:00:00Z',
    today: { orders: 52, cups: 68, revenue: 1030000 },
  },
];

const menuCatalog = [
  { id: 'coffee-1', name: 'Es Kopi Susu Gula Aren', category: 'Coffee', price: 15000 },
  { id: 'coffee-2', name: 'Americano', category: 'Coffee', price: 12000 },
  { id: 'coffee-3', name: 'Kopi Susu Caramel', category: 'Coffee', price: 17000 },
  { id: 'coffee-4', name: 'Caffè Latte', category: 'Coffee', price: 16000 },
  { id: 'non-coffee-1', name: 'Matcha Latte', category: 'Non-Coffee', price: 16000 },
  { id: 'non-coffee-2', name: 'Coklat Klasik', category: 'Non-Coffee', price: 15000 },
  { id: 'non-coffee-3', name: 'Red Velvet Latte', category: 'Non-Coffee', price: 15000 },
  { id: 'non-coffee-4', name: 'Taro Milk', category: 'Non-Coffee', price: 15000 },
];

const baristaMeta = [
  { id: 'barista-1', name: 'Rizky Pratama', prefix: 'BRP' },
  { id: 'barista-2', name: 'Dinda Ayu', prefix: 'BDA' },
];

function seeded(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function formatDateLabel(dateStr: string, hour: number, minute: number): string {
  const [y, m, d] = dateStr.split('-');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  return `${Number(d)} ${months[Number(m) - 1]} ${y}, ${hh}:${mm}`;
}

export function buildMockReport(opts: {
  period: 'today' | '7d' | 'month' | 'year' | 'custom';
  from: string;
  to: string;
  baristaId?: string;
  paymentMethod?: string;
}): ReportData {
  // Default range August–November 2026 if period is year, otherwise use from..to
  const startStr = opts.period === 'year' ? '2026-08-01' : opts.from.slice(0, 10);
  const endStr = opts.period === 'year' ? '2026-11-30' : opts.to.slice(0, 10);

  const startDate = new Date(`${startStr}T00:00:00Z`);
  const endDate = new Date(`${endStr}T00:00:00Z`);

  let cash = 0;
  let qris = 0;
  let cups = 0;
  let successCount = 0;
  let voidCount = 0;
  let voidAmount = 0;
  let cashOrders = 0;
  let qrisOrders = 0;

  const trend: Array<{ date: string; revenue: number; cups: number; orders: number; voids: number }> = [];
  const orders: Order[] = [];

  const baristaTotals = new Map<
    string,
    { name: string; orders: number; cups: number; cash: number; qris: number; revenue: number; voids: number }
  >();
  const menuTotals = new Map<
    string,
    { menuId: string; name: string; category: string; cups: number; revenue: number }
  >();

  for (let d = new Date(startDate); d <= endDate; d.setUTCDate(d.getUTCDate() + 1)) {
    const dateKey = d.toISOString().slice(0, 10);
    const compactDate = dateKey.replace(/-/g, '');
    const dayOfWeek = d.getUTCDay(); // 0 = Sun, 6 = Sat
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    let dayRevenue = 0;
    let dayCups = 0;
    let dayOrders = 0;
    let dayVoids = 0;

    for (let bIdx = 0; bIdx < baristaMeta.length; bIdx++) {
      const b = baristaMeta[bIdx];
      if (opts.baristaId && opts.baristaId !== b.id) continue;

      const daySeed = Number(compactDate) * 13 + bIdx * 97;
      // Weekday: 50-85 cups, Weekend: 100-128 cups
      const targetCups = isWeekend
        ? 100 + Math.floor(seeded(daySeed) * 29)
        : 50 + Math.floor(seeded(daySeed) * 36);

      const bEntry = baristaTotals.get(b.id) ?? {
        name: b.name,
        orders: 0,
        cups: 0,
        cash: 0,
        qris: 0,
        revenue: 0,
        voids: 0,
      };

      let cupsLeft = targetCups;
      let seq = 1;

      while (cupsLeft > 0) {
        const orderSeed = daySeed + seq * 31;
        const qty = Math.min(cupsLeft, 1 + Math.floor(seeded(orderSeed) * 2));
        cupsLeft -= qty;

        const menu = menuCatalog[Math.floor(seeded(orderSeed + 7) * menuCatalog.length)];
        const method: 'cash' | 'qris' = seeded(orderSeed + 13) > 0.45 ? 'qris' : 'cash';
        const isCancel = seeded(orderSeed + 19) < 0.03; // ~3% cancel rate

        if (opts.paymentMethod && opts.paymentMethod !== method) {
          seq++;
          continue;
        }

        const total = menu.price * qty;
        const inv = `${b.prefix}-${compactDate}-${String(seq).padStart(3, '0')}`;

        if (isCancel) {
          voidCount++;
          voidAmount += total;
          dayVoids++;
          bEntry.voids++;
        } else {
          successCount++;
          cups += qty;
          dayCups += qty;
          dayOrders++;
          dayRevenue += total;
          bEntry.orders++;
          bEntry.cups += qty;
          bEntry.revenue += total;

          if (method === 'cash') {
            cash += total;
            cashOrders++;
            bEntry.cash += total;
          } else {
            qris += total;
            qrisOrders++;
            bEntry.qris += total;
          }

          const mEntry = menuTotals.get(menu.id) ?? {
            menuId: menu.id,
            name: menu.name,
            category: menu.category,
            cups: 0,
            revenue: 0,
          };
          mEntry.cups += qty;
          mEntry.revenue += total;
          menuTotals.set(menu.id, mEntry);
        }

        // Keep sample detailed orders (up to 150 rows) so PDF/UI stays fast
        if (orders.length < 150) {
          const hour = 8 + Math.floor((seq * 12) / 60);
          const minute = (seq * 7) % 60;
          orders.push({
            id: `${inv}`,
            invoiceNumber: inv,
            baristaId: b.id,
            baristaName: b.name,
            paymentMethod: method,
            totalAmount: total,
            cashReceived: method === 'cash' ? Math.ceil(total / 10000) * 10000 : null,
            changeAmount: method === 'cash' ? Math.ceil(total / 10000) * 10000 - total : null,
            status: isCancel ? 'void' : 'success',
            voidReason: isCancel ? 'Salah input pesanan' : null,
            createdAt: `${dateKey}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00Z`,
            createdAtLabel: formatDateLabel(dateKey, hour, minute),
            items: [
              {
                id: `${inv}-1`,
                orderId: inv,
                menuId: menu.id,
                menuName: menu.name,
                price: menu.price,
                quantity: qty,
                subtotal: total,
              },
            ],
          });
        }

        seq++;
      }

      baristaTotals.set(b.id, bEntry);
    }

    trend.push({
      date: dateKey,
      revenue: dayRevenue,
      cups: dayCups,
      orders: dayOrders,
      voids: dayVoids,
    });
  }

  const revenue = cash + qris;
  const selectedBarista = mockBaristas.find((b) => b.id === opts.baristaId);

  return {
    meta: {
      from: `${startStr}T00:00:00.000Z`,
      to: `${endStr}T23:59:59.999Z`,
      periodLabel: `${startStr} s.d. ${endStr}`,
      baristaId: opts.baristaId ?? null,
      baristaName: selectedBarista ? selectedBarista.name : 'Semua barista',
      paymentMethod: (opts.paymentMethod as 'cash' | 'qris') || null,
      paymentLabel: opts.paymentMethod ? opts.paymentMethod.toUpperCase() : 'Semua metode',
      printedAt: '10 Des 2026, 14:08 WIB',
    },
    summary: {
      successCount,
      voidCount,
      cups,
      cash,
      qris,
      revenue,
      voidAmount,
      cashOrders,
      qrisOrders,
    },
    trend,
    perBarista: Array.from(baristaTotals.entries()).map(([baristaId, v]) => ({
      baristaId,
      ...v,
    })),
    perMenu: Array.from(menuTotals.values()).map((m) => ({
      ...m,
      revenueShare: revenue > 0 ? Math.round((m.revenue / revenue) * 100) : 0,
      cupShare: cups > 0 ? Math.round((m.cups / cups) * 100) : 0,
    })),
    orders,
  };
}
