import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Coffee,
  ImagePlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { SectionHeader } from './SectionHeader';
import { Button } from '../common/Button';
import { Input } from '../common/Field';
import { Modal } from '../common/Modal';
import { Switch } from '../common/Switch';
import { Badge } from '../common/Badge';
import { EmptyState } from '../common/EmptyState';
import { MenuImage } from '../common/MenuImage';
import { Spinner } from '../common/Spinner';
import { useToast } from '../../contexts/ToastContext';
import { api, errorMessage } from '../../lib/api';
import { mockPublicHome } from '../../data/mockPublicHome';
import { rupiah } from '../../lib/format';
import type { Menu } from '../../types';

interface MenuFormState {
  name: string;
  category: string;
  price: string;
  imageUrl: string;
  isAvailable: boolean;
  isBestSeller: boolean;
}

const emptyForm: MenuFormState = {
  name: '',
  category: '',
  price: '',
  imageUrl: '',
  isAvailable: true,
  isBestSeller: false,
};

export function MenusSection() {
  const { toast } = useToast();
  const [menus, setMenus] = useState<Menu[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Menu | null>(null);
  const [form, setForm] = useState<MenuFormState>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Menu | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    api
      .get<{ menus: Menu[] }>('/admin/menus')
      .then((response) => setMenus(response.menus))
      .catch(() => {
        setMenus(mockPublicHome.menus);
        setError(null);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    document.title = 'Manajemen Menu — Admin All In Kopi';
  }, []);

  const categories = useMemo(() => [...new Set(menus.map((menu) => menu.category))], [menus]);
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return menus;
    return menus.filter(
      (menu) => menu.name.toLowerCase().includes(query) || menu.category.toLowerCase().includes(query),
    );
  }, [menus, search]);

  function openCreate() {
    setEditing(null);
    setForm({ ...emptyForm, category: categories[0] ?? '' });
    setFormError(null);
    setFormOpen(true);
  }

  function openEdit(menu: Menu) {
    setEditing(menu);
    setForm({
      name: menu.name,
      category: menu.category,
      price: String(menu.price),
      imageUrl: menu.imageUrl ?? '',
      isAvailable: menu.isAvailable,
      isBestSeller: menu.isBestSeller,
    });
    setFormError(null);
    setFormOpen(true);
  }

  async function handleUpload(file: File) {
    setUploading(true);
    setFormError(null);
    try {
      const response = await api.upload<{ url: string }>('/admin/uploads', file);
      setForm((current) => ({ ...current, imageUrl: response.url }));
      toast('Foto menu berhasil diunggah.', 'success');
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const price = Number(form.price);
    if (form.name.trim().length < 2) return setFormError('Nama menu minimal 2 karakter.');
    if (form.category.trim().length < 2) return setFormError('Kategori minimal 2 karakter.');
    if (!Number.isInteger(price) || price < 0) return setFormError('Harga harus angka bulat dan tidak negatif.');

    setSaving(true);
    setFormError(null);
    const payload = {
      name: form.name.trim(),
      category: form.category.trim(),
      price,
      imageUrl: form.imageUrl.trim() || null,
      isAvailable: form.isAvailable,
      isBestSeller: form.isBestSeller,
    };
    try {
      if (editing) {
        await api.put(`/admin/menus/${editing.id}`, payload);
        toast(`Menu "${payload.name}" diperbarui.`, 'success');
      } else {
        await api.post('/admin/menus', payload);
        toast(`Menu "${payload.name}" ditambahkan.`, 'success');
      }
      setFormOpen(false);
      load();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function toggleField(menu: Menu, field: 'isAvailable' | 'isBestSeller') {
    setUpdatingId(menu.id);
    try {
      const response = await api.put<{ menu: Menu }>(`/admin/menus/${menu.id}`, {
        name: menu.name,
        category: menu.category,
        price: menu.price,
        imageUrl: menu.imageUrl,
        isAvailable: field === 'isAvailable' ? !menu.isAvailable : menu.isAvailable,
        isBestSeller: field === 'isBestSeller' ? !menu.isBestSeller : menu.isBestSeller,
      });
      setMenus((current) => current.map((item) => (item.id === menu.id ? response.menu : item)));
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.del(`/admin/menus/${deleteTarget.id}`);
      toast(`Menu "${deleteTarget.name}" dihapus.`, 'info');
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Manajemen menu"
        description="Atur katalog yang muncul di landing page dan kasir barista."
        actions={
          <Button onClick={openCreate} leftIcon={<Plus className="h-4 w-4" />}>
            Tambah Menu
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari menu atau kategori…"
            aria-label="Cari menu"
            className="h-11 w-full rounded-xl border border-line bg-white pl-10 pr-3 text-sm text-ink placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand-100/70"
          />
        </div>
        <p className="text-xs font-semibold text-muted">
          {menus.filter((menu) => menu.isAvailable).length} tersedia · {menus.length} total menu
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="card-surface h-72 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card-surface">
          <EmptyState
            icon={Coffee}
            title={search ? 'Menu tidak ditemukan' : 'Belum ada menu'}
            description={
              search
                ? 'Coba kata kunci lain.'
                : 'Tambahkan menu pertama supaya muncul di landing page dan kasir.'
            }
            action={
              !search ? (
                <Button onClick={openCreate} leftIcon={<Plus className="h-4 w-4" />}>
                  Tambah Menu
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((menu) => (
            <article
              key={menu.id}
              className={`card-surface flex flex-col overflow-hidden ${
                menu.isAvailable ? '' : 'border-slate-200 bg-slate-50/60'
              }`}
            >
              <div className="relative">
                <MenuImage src={menu.imageUrl} alt={menu.name} className="aspect-[16/10] w-full" />
                <div className="absolute left-3 top-3 flex gap-1.5">
                  {menu.isBestSeller && <Badge tone="gold">Best Seller</Badge>}
                  {!menu.isAvailable && <Badge tone="gray">Habis</Badge>}
                </div>
              </div>
              <div className="flex flex-1 flex-col p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted">{menu.category}</p>
                <h3 className="mt-1 text-[15px] font-bold leading-snug text-ink">{menu.name}</h3>
                <p className="tnum mt-1 text-base font-extrabold text-brand">{rupiah(menu.price)}</p>

                <div className="mt-4 space-y-2 border-t border-line pt-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-muted">Tersedia di kasir</span>
                    <Switch
                      checked={menu.isAvailable}
                      onChange={() => toggleField(menu, 'isAvailable')}
                      disabled={updatingId === menu.id}
                      label={`Tersedia ${menu.name}`}
                      size="sm"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-muted">Best seller</span>
                    <Switch
                      checked={menu.isBestSeller}
                      onChange={() => toggleField(menu, 'isBestSeller')}
                      disabled={updatingId === menu.id}
                      label={`Best seller ${menu.name}`}
                      size="sm"
                    />
                  </div>
                </div>

                <div className="mt-4 flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    className="flex-1"
                    onClick={() => openEdit(menu)}
                    leftIcon={<Pencil className="h-3.5 w-3.5" />}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:bg-red-50 hover:text-red-700"
                    onClick={() => setDeleteTarget(menu)}
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                  >
                    Hapus
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit menu' : 'Tambah menu baru'}
        description="Perubahan langsung tampil di landing page dan kasir."
        dismissible={!saving}
      >
        <form id="menu-form" onSubmit={handleSubmit} className="space-y-5">
          <Input
            label="Nama menu"
            name="menu-name"
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            placeholder="Contoh: Es Kopi Susu Gula Aren"
            required
          />

          <div className="grid items-start gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="menu-category" className="text-sm font-semibold text-ink">
                Kategori <span className="text-red-500">*</span>
              </label>
              <select
                id="menu-category"
                value={form.category === 'Non-Coffee' ? 'Non-Coffee' : 'Coffee'}
                onChange={(event) => setForm({ ...form, category: event.target.value })}
                required
                className="h-11 w-full rounded-xl border border-line bg-white px-3.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand-100/70"
              >
                <option value="Coffee">Coffee</option>
                <option value="Non-Coffee">Non-Coffee</option>
              </select>
            </div>

            <Input
              label="Harga (Rp)"
              name="menu-price"
              type="number"
              inputMode="numeric"
              min={0}
              step={500}
              value={form.price}
              onChange={(event) => setForm({ ...form, price: event.target.value })}
              placeholder="15000"
              required
            />
          </div>

          <div className="border-t border-slate-100 pt-5">
            <p className="text-sm font-semibold text-ink">Foto menu</p>
            <div className="mt-2.5 flex items-start gap-4">
              <MenuImage
                src={form.imageUrl || null}
                alt="Pratinjau foto menu"
                className="h-24 w-32 shrink-0 rounded-lg border border-line"
                iconClassName="h-6 w-6"
              />
              <div className="min-w-0 flex-1 space-y-2">
                <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-line bg-white px-3 text-xs font-bold text-ink transition-colors hover:border-brand-200 hover:bg-skysoft">
                  {uploading ? <Spinner className="h-4 w-4" /> : <Upload className="h-3.5 w-3.5" />}
                  {uploading ? 'Mengunggah…' : 'Upload foto'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    disabled={uploading}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) handleUpload(file);
                      event.target.value = '';
                    }}
                  />
                </label>
                <p className="text-[11px] text-muted">JPG, PNG, atau WEBP · maks. 5 MB.</p>
                <input
                  value={form.imageUrl}
                  onChange={(event) => setForm({ ...form, imageUrl: event.target.value })}
                  placeholder="atau tempel URL foto"
                  className="h-9 w-full rounded-lg border border-line bg-white px-2.5 text-xs text-ink placeholder:text-slate-400 focus:border-brand focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
            <label className="flex items-center justify-between gap-3 py-1">
              <span className="text-sm font-semibold text-ink">Tersedia</span>
              <Switch
                checked={form.isAvailable}
                onChange={(value) => setForm({ ...form, isAvailable: value })}
                label="Tersedia"
                size="sm"
              />
            </label>
            <label className="flex items-center justify-between gap-3 py-1">
              <span className="text-sm font-semibold text-ink">Best Seller</span>
              <Switch
                checked={form.isBestSeller}
                onChange={(value) => setForm({ ...form, isBestSeller: value })}
                label="Best Seller"
                size="sm"
              />
            </label>
          </div>

          {formError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700">
              {formError}
            </div>
          )}

          {!form.imageUrl && (
            <p className="flex items-center gap-2 text-xs text-muted">
              <ImagePlus className="h-3.5 w-3.5" /> Tanpa foto, kartu menu memakai ilustrasi kopi bawaan.
            </p>
          )}

          <div className="mt-6 flex justify-end gap-3 border-t border-slate-200 pt-5">
            <Button variant="secondary" className="px-5 py-2.5" onClick={() => setFormOpen(false)} disabled={saving}>
              Batal
            </Button>
            <Button type="submit" className="px-5 py-2.5" loading={saving}>
              {editing ? 'Simpan Perubahan' : 'Tambah Menu'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Hapus menu?"
        description="Riwayat transaksi tetap aman karena menyimpan snapshot nama dan harga."
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Batal
            </Button>
            <Button variant="danger" className="flex-1" loading={deleting} onClick={handleDelete}>
              Ya, Hapus
            </Button>
          </div>
        }
        dismissible={!deleting}
        size="sm"
      >
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div className="text-sm text-red-800">
            <p className="font-bold">{deleteTarget?.name}</p>
            <p className="mt-0.5 text-xs leading-relaxed">
              Menu akan hilang dari katalog dan kasir. Laporan lama tetap menampilkan nama serta harga saat
              transaksi terjadi.
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
}
