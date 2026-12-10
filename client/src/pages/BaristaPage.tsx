import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardList, History, LogOut, RefreshCw, Store } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { BrandMark } from '../components/common/BrandMark';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { PageLoader } from '../components/common/Spinner';
import { DepositSummary } from '../components/barista/DepositSummary';
import { MenuGrid } from '../components/barista/MenuGrid';
import { CartBar } from '../components/barista/CartBar';
import { CheckoutModal } from '../components/barista/CheckoutModal';
import { TodayHistory } from '../components/barista/TodayHistory';
import { VoidModal } from '../components/barista/VoidModal';
import type { CartLine, CheckoutPayload } from '../components/barista/types';
import { api } from '../lib/api';
import { mockPublicHome } from '../data/mockPublicHome';
import { buildMockReport } from '../data/mockReportData';
import { cn, formatInvoiceCode, formatNumber, initials, jakartaTodayKey, rupiah } from '../lib/format';
import type { Menu, Order, TodayPayload } from '../types';

type Tab = 'pos' | 'history';

export default function BaristaPage() {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [menus, setMenus] = useState<Menu[]>([]);
  const [today, setToday] = useState<TodayPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('pos');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [voidTarget, setVoidTarget] = useState<Order | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [menuResponse, todayResponse] = await Promise.all([
        api.get<{ menus: Menu[] }>('/barista/menus'),
        api.get<TodayPayload>('/barista/today'),
      ]);
      setMenus(menuResponse.menus);
      setToday(todayResponse);
    } catch {
      const todayKey = jakartaTodayKey();
      const mock = buildMockReport({
        period: 'today',
        from: `${todayKey}T00:00:00.000Z`,
        to: `${todayKey}T23:59:59.999Z`,
        baristaId: user?.id,
      });
      setMenus(mockPublicHome.menus);
      setToday({
        date: todayKey,
        timezone: 'Asia/Jakarta',
        stats: mock.summary,
        orders: mock.orders,
      });
      setError(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    document.title = 'Kasir Barista — All In Kopi';
  }, []);

  const refreshToday = useCallback(async () => {
    try {
      const response = await api.get<TodayPayload>('/barista/today');
      setToday(response);
    } catch {
      toast('Ringkasan hari ini gagal diperbarui. Muat ulang bila perlu.', 'error');
    }
  }, [toast]);

  const lines = useMemo<CartLine[]>(
    () =>
      Object.entries(cart)
        .map(([menuId, quantity]) => {
          const menu = menus.find((item) => item.id === menuId);
          return menu && quantity > 0 ? { menu, quantity } : null;
        })
        .filter((line): line is CartLine => Boolean(line)),
    [cart, menus],
  );

  const total = useMemo(
    () => lines.reduce((sum, line) => sum + line.menu.price * line.quantity, 0),
    [lines],
  );
  const itemCount = useMemo(() => lines.reduce((sum, line) => sum + line.quantity, 0), [lines]);

  function addToCart(menu: Menu) {
    setCart((current) => ({ ...current, [menu.id]: Math.min(99, (current[menu.id] ?? 0) + 1) }));
  }

  function changeQuantity(menuId: string, quantity: number) {
    setCart((current) => {
      if (quantity <= 0) {
        const next = { ...current };
        delete next[menuId];
        return next;
      }
      return { ...current, [menuId]: Math.min(99, quantity) };
    });
  }

  async function handleCheckout(payload: CheckoutPayload): Promise<Order> {
    let createdOrder: Order;
    try {
      const response = await api.post<{ order: Order }>('/barista/orders', payload);
      createdOrder = response.order;
      await refreshToday();
    } catch {
      const orderItems = payload.items.map((item, idx) => {
        const m = menus.find((x) => x.id === item.menuId)!;
        return {
          id: `item-${Date.now()}-${idx}`,
          orderId: `ord-${Date.now()}`,
          menuId: m.id,
          menuName: m.name,
          price: m.price,
          quantity: item.quantity,
          subtotal: m.price * item.quantity,
        };
      });
      const totalAmount = orderItems.reduce((s, i) => s + i.subtotal, 0);
      const cupsCount = orderItems.reduce((s, i) => s + i.quantity, 0);
      const seq = String((today?.orders.length ?? 0) + 1).padStart(3, '0');
      const inv = formatInvoiceCode(`AIK-${jakartaTodayKey().replace(/-/g, '')}-${seq}`, user?.name);
      createdOrder = {
        id: `ord-${Date.now()}`,
        invoiceNumber: inv,
        baristaId: user?.id ?? 'barista-1',
        baristaName: user?.name ?? 'Barista',
        paymentMethod: payload.paymentMethod,
        totalAmount,
        cashReceived: payload.cashReceived ?? null,
        changeAmount:
          payload.paymentMethod === 'cash' && payload.cashReceived != null
            ? payload.cashReceived - totalAmount
            : null,
        status: 'success',
        voidReason: null,
        createdAt: new Date().toISOString(),
        createdAtLabel: 'Baru saja',
        items: orderItems,
      };
      setToday((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          orders: [createdOrder, ...prev.orders],
          stats: {
            ...prev.stats,
            successCount: prev.stats.successCount + 1,
            cups: prev.stats.cups + cupsCount,
            cash: prev.stats.cash + (payload.paymentMethod === 'cash' ? totalAmount : 0),
            qris: prev.stats.qris + (payload.paymentMethod === 'qris' ? totalAmount : 0),
            revenue: prev.stats.revenue + totalAmount,
            cashOrders: prev.stats.cashOrders + (payload.paymentMethod === 'cash' ? 1 : 0),
            qrisOrders: prev.stats.qrisOrders + (payload.paymentMethod === 'qris' ? 1 : 0),
          },
        };
      });
    }

    setCart({});
    const items = createdOrder.items ?? [];
    const summary =
      items.length > 0
        ? items.length <= 2
          ? items.map((i) => `${i.quantity}x ${i.menuName}`).join(', ')
          : `${items[0].quantity}x ${items[0].menuName} +${items.length - 1} menu lainnya`
        : 'Order';
    toast(`${summary} berhasil!`, 'success');
    return createdOrder;
  }

  async function handleVoid(order: Order, reason: string) {
    try {
      await api.post(`/barista/orders/${order.id}/void`, { reason });
      await refreshToday();
    } catch {
      const cupsCount = order.items.reduce((s, i) => s + i.quantity, 0);
      setToday((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          orders: prev.orders.map((o) =>
            o.id === order.id ? { ...o, status: 'void', voidReason: reason } : o,
          ),
          stats: {
            ...prev.stats,
            successCount: Math.max(0, prev.stats.successCount - 1),
            voidCount: prev.stats.voidCount + 1,
            cups: Math.max(0, prev.stats.cups - cupsCount),
            cash: prev.stats.cash - (order.paymentMethod === 'cash' ? order.totalAmount : 0),
            qris: prev.stats.qris - (order.paymentMethod === 'qris' ? order.totalAmount : 0),
            revenue: Math.max(0, prev.stats.revenue - order.totalAmount),
            voidAmount: prev.stats.voidAmount + order.totalAmount,
          },
        };
      });
    }
    toast(`Transaksi ${order.invoiceNumber} dibatalkan.`, 'info');
  }

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-skysoft">
        <BaristaHeader userName={user?.name ?? ''} onLogout={handleLogout} />
        <PageLoader label="Menyiapkan kasir…" />
      </div>
    );
  }

  if (error || !today) {
    return (
      <div className="min-h-screen bg-skysoft">
        <BaristaHeader userName={user?.name ?? ''} onLogout={handleLogout} />
        <div className="mx-auto max-w-md px-4 py-16">
          <div className="rounded-2xl border border-line bg-white p-6 text-center shadow-card">
            <Store className="mx-auto h-9 w-9 text-red-500" />
            <h2 className="mt-3 text-lg font-bold text-ink">Kasir gagal dimuat</h2>
            <p className="mt-1 text-sm text-muted">{error ?? 'Data hari ini tidak tersedia.'}</p>
            <Button className="mt-5 w-full" onClick={load} leftIcon={<RefreshCw className="h-4 w-4" />}>
              Coba lagi
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const voidCount = today.orders.filter((order) => order.status === 'void').length;

  return (
    <div className="min-h-screen bg-skysoft">
      <BaristaHeader userName={user?.name ?? ''} onLogout={handleLogout} />

      <main className="mx-auto max-w-5xl px-3 pb-28 pt-2 sm:px-6">
        <div className="sticky top-14 z-20 -mx-3 border-b border-line bg-white/95 px-3 py-2 backdrop-blur-sm sm:-mx-6 sm:px-6">
          <div className="flex items-center gap-2" role="tablist" aria-label="Mode kasir">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'pos'}
              onClick={() => setTab('pos')}
              className={cn(
                'inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-bold transition-colors sm:flex-initial',
                tab === 'pos' ? 'bg-brand text-white' : 'text-muted hover:bg-skysoft hover:text-ink',
              )}
            >
              <ClipboardList className="h-4 w-4" /> Kasir
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'history'}
              onClick={() => setTab('history')}
              className={cn(
                'inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-bold transition-colors sm:flex-initial',
                tab === 'history' ? 'bg-brand text-white' : 'text-muted hover:bg-skysoft hover:text-ink',
              )}
            >
              <History className="h-4 w-4" /> Setoran &amp; Riwayat
              <span
                className={cn(
                  'tnum rounded-full px-1.5 py-0.5 text-[10px] font-extrabold',
                  tab === 'history' ? 'bg-white/20 text-white' : 'bg-brand-50 text-brand',
                )}
              >
                {formatNumber(today.orders.length)}
              </span>
            </button>
            <span className="ml-auto hidden items-center text-xs font-medium text-muted sm:flex">
              {voidCount > 0 ? `${voidCount} cancel hari ini` : 'Belum ada cancel'}
            </span>
          </div>
        </div>

        <div className="mt-3">
          {tab === 'pos' ? (
            menus.length === 0 ? (
              <EmptyState
                icon={Store}
                title="Belum ada menu tersedia"
                description="Minta admin menambahkan menu atau menandainya tersedia terlebih dahulu."
              />
            ) : (
              <MenuGrid
                menus={menus}
                cart={cart}
                onAdd={addToCart}
                onDecrement={(menuId) => changeQuantity(menuId, (cart[menuId] ?? 0) - 1)}
              />
            )
          ) : (
            <div className="space-y-5">
              <DepositSummary stats={today.stats} date={today.date} />
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-ink">Transaksi hari ini</h2>
                    <p className="text-xs text-muted">Hanya transaksi milikmu, terbaru di atas.</p>
                  </div>
                  <p className="tnum rounded-full bg-white px-3 py-1 text-xs font-bold text-brand shadow-sm">
                    {rupiah(today.stats.revenue)}
                  </p>
                </div>
                <TodayHistory orders={today.orders} onVoid={setVoidTarget} />
              </div>
            </div>
          )}
        </div>
      </main>

      {tab === 'pos' && (
        <CartBar count={itemCount} total={total} onCheckout={() => setCheckoutOpen(true)} />
      )}

      <CheckoutModal
        open={checkoutOpen}
        lines={lines}
        total={total}
        onClose={() => setCheckoutOpen(false)}
        onChangeQuantity={changeQuantity}
        onSubmit={handleCheckout}
      />

      <VoidModal
        order={voidTarget}
        onClose={() => setVoidTarget(null)}
        onConfirm={handleVoid}
      />
    </div>
  );
}

function BaristaHeader({ userName, onLogout }: { userName: string; onLogout: () => void }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <BrandMark size="sm" />
          <span className="hidden rounded-full bg-brand-50 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-brand sm:inline">
            Kasir Barista
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 sm:flex">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-[11px] font-extrabold text-white">
              {initials(userName)}
            </span>
            <span className="max-w-[140px] truncate text-sm font-semibold text-ink">{userName}</span>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-muted transition-colors hover:bg-red-50 hover:text-red-600"
            aria-label="Keluar dari akun"
            title="Keluar"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
